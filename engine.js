const DB_NAME = 'ironpulse_vault_db';
const DB_VERSION = 1;
const STORE_NAME = 'state_store';
const STATE_KEY = 'primary_state_v1';
const LS_KEY = 'ironpulse_state_mirror_v1';
const RECOVERY_PREFIX = 'IP1';

// --- STANDALONE HOME SCREEN DETECTION ---
export function isStandalonePWA() {
  if (typeof window === 'undefined') return false;
  const iosStandalone = window.navigator && window.navigator.standalone === true;
  const displayModeStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  return Boolean(iosStandalone || displayModeStandalone);
}

// --- DETERMINISTIC CHECKSUM & UTF-8 BASE64URL HELPERS ---
function fnv1aHex(str) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function utf8ToBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(b64url) {
  const normalized = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function isValidStateObject(candidate) {
  return (
    Boolean(candidate) &&
    typeof candidate === 'object' &&
    !Array.isArray(candidate) &&
    typeof candidate.schemaVersion === 'number'
  );
}

// --- 3-LAYER STORAGE ENGINE (WEBKIT PERSIST + INDEXEDDB + LOCALSTORAGE MIRROR) ---
class StorageEngine {
  constructor() {
    this.dbPromise = null;
    this.persisted = false;
  }

  async init() {
    if (typeof navigator !== 'undefined' && navigator.storage) {
      try {
        const already =
          typeof navigator.storage.persisted === 'function'
            ? await navigator.storage.persisted()
            : false;
        this.persisted = already
          ? true
          : typeof navigator.storage.persist === 'function'
          ? await navigator.storage.persist()
          : false;
      } catch (_) {
        this.persisted = false;
      }
    }

    await this.openDB();
    return { persisted: this.persisted };
  }

  openDB() {
    if (this.dbPromise) return this.dbPromise;
    if (typeof indexedDB === 'undefined') {
      this.dbPromise = Promise.resolve(null);
      return this.dbPromise;
    }

    this.dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = () => {
          const db = req.result;
          db.onversionchange = () => {
            db.close();
            this.dbPromise = null;
          };
          resolve(db);
        };
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });

    return this.dbPromise;
  }

  readLocalMirror() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return isValidStateObject(parsed) ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  writeLocalMirror(plainState) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(plainState));
      return true;
    } catch (_) {
      return false;
    }
  }

  async readIndexedDB() {
    const db = await this.openDB();
    if (!db) return null;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(STATE_KEY);
        req.onsuccess = () => {
          const val = req.result;
          resolve(isValidStateObject(val) ? val : null);
        };
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async writeIndexedDB(plainState) {
    const db = await this.openDB();
    if (!db) return false;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(plainState, STATE_KEY);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async loadState() {
    const [idbState, lsState] = await Promise.all([
      this.readIndexedDB(),
      Promise.resolve(this.readLocalMirror())
    ]);

    if (idbState && lsState) {
      const idbTs = Number(idbState.updatedAt) || 0;
      const lsTs = Number(lsState.updatedAt) || 0;
      if (lsTs > idbTs) {
        this.writeIndexedDB(lsState);
        return lsState;
      }
      if (idbTs > lsTs) {
        this.writeLocalMirror(idbState);
      }
      return idbState;
    }

    if (idbState) {
      this.writeLocalMirror(idbState);
      return idbState;
    }

    if (lsState) {
      this.writeIndexedDB(lsState);
      return lsState;
    }

    return null;
  }

  async saveState(plainState) {
    if (!isValidStateObject(plainState)) return;
    this.writeLocalMirror(plainState);
    await this.writeIndexedDB(plainState);
  }

  saveSyncSnapshot(plainState) {
    if (!isValidStateObject(plainState)) return;
    this.writeLocalMirror(plainState);
    this.writeIndexedDB(plainState);
  }
}

export const storageEngine = new StorageEngine();

// --- MUSIC-FRIENDLY WEB AUDIO SYNTH & CONCISE SPEECH COACH ---
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.mode = 'chimes'; // 'chimes' | 'coach' | 'silent'
    this.voiceRate = 1.0;
    this.preferredVoice = null;
    this.unlocked = false;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshVoices();
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', () => this.refreshVoices());
      } else {
        window.speechSynthesis.onvoiceschanged = () => this.refreshVoices();
      }
    }
  }

  refreshVoices() {
    try {
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) return;

      const english = voices.filter((v) => /^en(-|_)/i.test(v.lang));
      const pool = english.length > 0 ? english : voices;

      // Prioritize enhanced/local Apple voices (e.g., Karen, Daniel, Samantha) for crisp offline cues
      this.preferredVoice =
        pool.find((v) => v.localService && /enhanced|premium|siri/i.test(v.name)) ||
        pool.find((v) => v.localService && /karen|daniel|samantha|moira/i.test(v.name)) ||
        pool.find((v) => v.localService) ||
        pool[0] ||
        null;
    } catch (_) {
      this.preferredVoice = null;
    }
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (typeof navigator !== 'undefined' && 'audioSession' in navigator) {
      try {
        navigator.audioSession.type = 'transient';
      } catch (_) {}
    }

    if (!this.unlocked) {
      try {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        this.unlocked = true;
      } catch (_) {}
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window && !this.preferredVoice) {
      this.refreshVoices();
    }
  }

  setMode(nextMode) {
    this.mode = nextMode;
    if (nextMode === 'silent') {
      this.stopAll();
    } else if (nextMode === 'chimes') {
      this.cancelSpeech();
    }
  }

  setVoiceRate(rate) {
    const numeric = Number(rate);
    if (!Number.isNaN(numeric)) {
      this.voiceRate = Math.min(1.4, Math.max(0.75, numeric));
    }
  }

  scheduleTone(freq, offsetSec, durationSec, peakGain = 0.12, wave = 'sine') {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const start = Math.max(ctx.currentTime, ctx.currentTime + offsetSec);
      const stop = start + durationSec;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + Math.min(0.012, durationSec * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, stop);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(stop + 0.005);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    } catch (_) {}
  }

  playCue(type) {
    if (this.mode === 'silent') return;

    switch (type) {
      case 'tap':
        // Subtle anodized hardware tick
        this.scheduleTone(420, 0, 0.026, 0.04, 'triangle');
        break;

      case 'pip':
        // Clean 3-2-1 countdown pip
        this.scheduleTone(784, 0, 0.085, 0.11, 'sine');
        break;

      case 'start':
        // Ascending perfect fifth (C5 -> G5)
        this.scheduleTone(523.25, 0, 0.11, 0.13, 'sine');
        this.scheduleTone(783.99, 0.09, 0.18, 0.15, 'sine');
        break;

      case 'sprint':
        // High-output interval sprint triad (D5 -> F#5 -> A5)
        this.scheduleTone(587.33, 0, 0.09, 0.14, 'triangle');
        this.scheduleTone(739.99, 0.075, 0.09, 0.14, 'triangle');
        this.scheduleTone(880.0, 0.15, 0.2, 0.17, 'triangle');
        break;

      case 'rest':
        // Warm descending rest interval (E5 -> B4)
        this.scheduleTone(659.25, 0, 0.12, 0.11, 'sine');
        this.scheduleTone(493.88, 0.11, 0.22, 0.12, 'sine');
        break;

      case 'restOver':
        // Crisp double-bell signaling next set ready (A5 -> E6)
        this.scheduleTone(880.0, 0, 0.1, 0.14, 'sine');
        this.scheduleTone(1174.66, 0.11, 0.2, 0.16, 'sine');
        break;

      case 'complete':
        // Rich major 9th completion resolution
        this.scheduleTone(523.25, 0, 0.14, 0.13, 'sine');
        this.scheduleTone(659.25, 0.1, 0.16, 0.13, 'sine');
        this.scheduleTone(783.99, 0.2, 0.18, 0.14, 'sine');
        this.scheduleTone(1046.5, 0.31, 0.36, 0.16, 'sine');
        break;

      default:
        break;
    }
  }

  speak(text, interrupt = true) {
    if (this.mode !== 'coach' || !text) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      const synth = window.speechSynthesis;
      if (interrupt) {
        synth.cancel();
      }
      if (!this.preferredVoice) {
        this.refreshVoices();
      }

      const utterance = new SpeechSynthesisUtterance(String(text).trim());
      if (this.preferredVoice) {
        utterance.voice = this.preferredVoice;
      }
      utterance.rate = this.voiceRate;
      utterance.pitch = 1.0;
      utterance.volume = 0.92;
      synth.speak(utterance);
    } catch (_) {}
  }

  cancelSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  stopAll() {
    this.cancelSpeech();
  }
}

export const audioEngine = new AudioEngine();

// --- SCREEN WAKE LOCK MANAGER (AUTO RE-ACQUIRES AFTER SPOTIFY / APP SWITCH) ---
class WakeLockManager {
  constructor() {
    this.sentinel = null;
    this.shouldHold = false;

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && this.shouldHold && !this.sentinel) {
          this.requestSentinel();
        }
      });
    }
  }

  async requestSentinel() {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    try {
      this.sentinel = await navigator.wakeLock.request('screen');
      this.sentinel.addEventListener('release', () => {
        this.sentinel = null;
      });
    } catch (_) {
      this.sentinel = null;
    }
  }

  async acquire() {
    this.shouldHold = true;
    if (!this.sentinel) {
      await this.requestSentinel();
    }
  }

  async release() {
    this.shouldHold = false;
    if (this.sentinel) {
      try {
        await this.sentinel.release();
      } catch (_) {}
      this.sentinel = null;
    }
  }
}

export const wakeLockManager = new WakeLockManager();

// --- ICLOUD SHARE SHEET & CHECKSUMMED CLIPBOARD VAULT TOOLS ---
export const backupTools = {
  async exportJSONFile(cleanState) {
    const serializedState = JSON.stringify(cleanState);
    const envelope = {
      app: 'IronPulse',
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      checksum: fnv1aHex(serializedState),
      state: cleanState
    };

    const jsonText = JSON.stringify(envelope, null, 2);
    const dateSlug = new Date().toISOString().slice(0, 10);
    const fileName = `ironpulse-backup-${dateSlug}.json`;

    if (typeof File !== 'undefined' && typeof navigator !== 'undefined' && navigator.share) {
      const file = new File([jsonText], fileName, { type: 'application/json' });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'IronPulse Backup',
          files: [file]
        });
        return true;
      }
    }

    // Fallback direct download if file share sheet is unavailable
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  },

  encodeRecoveryCode(cleanState) {
    const json = JSON.stringify(cleanState);
    const checksum = fnv1aHex(json);
    const encoded = utf8ToBase64Url(json);
    return `${RECOVERY_PREFIX}-${checksum}-${encoded}`;
  },

  decodeRecoveryCode(rawInput) {
    const compact = String(rawInput).replace(/\s+/g, '');
    const parts = compact.split('-');
    if (parts.length < 3 || parts[0] !== RECOVERY_PREFIX) {
      throw new Error('Recovery code must start with IP1-');
    }

    const expectedChecksum = parts[1].toLowerCase();
    const payload = parts.slice(2).join('-');

    let json;
    try {
      json = base64UrlToUtf8(payload);
    } catch (_) {
      throw new Error('Recovery code is truncated or unreadable');
    }

    const actualChecksum = fnv1aHex(json);
    if (actualChecksum !== expectedChecksum) {
      throw new Error('Checksum mismatch — recovery code was cut off');
    }

    let parsed;
    try {
      parsed = JSON.parse(json);
    } catch (_) {
      throw new Error('Recovery payload JSON is invalid');
    }

    if (!isValidStateObject(parsed)) {
      throw new Error('Recovery payload does not match IronPulse schema');
    }

    parsed.liveSession = null;
    return parsed;
  },

  parseImportedJSON(rawText) {
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (_) {
      throw new Error('Selected file is not valid JSON');
    }

    if (parsed && parsed.app === 'IronPulse' && isValidStateObject(parsed.state)) {
      if (parsed.checksum) {
        const computed = fnv1aHex(JSON.stringify(parsed.state));
        if (computed !== parsed.checksum) {
          throw new Error('Backup file checksum failed verification');
        }
      }
      parsed.state.liveSession = null;
      return parsed.state;
    }

    if (isValidStateObject(parsed)) {
      parsed.liveSession = null;
      return parsed;
    }

    throw new Error('Unrecognized IronPulse backup format');
  },

  async copyText(text) {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }

    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (!ok) {
      throw new Error('Clipboard copy failed');
    }
    return true;
  }
};
