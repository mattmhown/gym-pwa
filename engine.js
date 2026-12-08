// Existing mirror key: current installs already hold their full state here,
// so switching to localStorage-only needs no migration.
const LS_KEY = 'ironpulse_state_mirror_v1';

// Legacy IndexedDB copy (pre single-store). Read once, only if localStorage is empty.
const LEGACY_DB_NAME = 'ironpulse_vault_db';
const LEGACY_STORE_NAME = 'state_store';
const LEGACY_STATE_KEY = 'primary_state_v1';

// --- STANDALONE HOME SCREEN DETECTION ---
export function isStandalonePWA() {
  if (typeof window === 'undefined') return false;
  const iosStandalone = window.navigator && window.navigator.standalone === true;
  const displayModeStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  return Boolean(iosStandalone || displayModeStandalone);
}

function isValidStateObject(candidate) {
  return (
    Boolean(candidate) &&
    typeof candidate === 'object' &&
    !Array.isArray(candidate) &&
    typeof candidate.schemaVersion === 'number'
  );
}

// --- STORAGE: ONE SYNCHRONOUS localStorage KEY ---
// State is ~15 KB per 60 sessions. On iOS, localStorage and IndexedDB share the
// same origin storage and are cleared together, so a second copy adds no
// durability; the off-device backup is the JSON export.
export const storage = {
  load() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return isValidStateObject(parsed) ? parsed : null;
    } catch (_) {
      return null;
    }
  },

  save(plainState) {
    if (!isValidStateObject(plainState)) return false;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(plainState));
      return true;
    } catch (_) {
      return false;
    }
  },

  async requestPersistence() {
    if (typeof navigator === 'undefined' || !navigator.storage) return false;
    try {
      if (typeof navigator.storage.persisted === 'function' && (await navigator.storage.persisted())) {
        return true;
      }
      return typeof navigator.storage.persist === 'function' ? await navigator.storage.persist() : false;
    } catch (_) {
      return false;
    }
  },

  loadLegacyIndexedDB() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(LEGACY_DB_NAME);
        // The legacy DB never existed on this device: abort so we don't create an empty one.
        req.onupgradeneeded = () => req.transaction.abort();
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
        req.onsuccess = () => {
          const db = req.result;
          const done = (value) => {
            db.close();
            resolve(value);
          };
          try {
            if (!db.objectStoreNames.contains(LEGACY_STORE_NAME)) return done(null);
            const get = db
              .transaction(LEGACY_STORE_NAME, 'readonly')
              .objectStore(LEGACY_STORE_NAME)
              .get(LEGACY_STATE_KEY);
            get.onsuccess = () => done(isValidStateObject(get.result) ? get.result : null);
            get.onerror = () => done(null);
          } catch (_) {
            done(null);
          }
        };
      } catch (_) {
        resolve(null);
      }
    });
  }
};

// --- MUSIC-FRIENDLY WEB AUDIO SYNTH & CONCISE SPEECH COACH ---
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.mode = 'chimes'; // 'chimes' | 'coach' | 'silent'
    this.voiceRate = 1.0;
    this.preferredVoice = null;
    this.unlocked = false;
    this.ringInSilent = false;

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

  // iOS Web Audio defaults to the 'ambient' session: it mixes with Spotify but is
  // muted by Silent mode. 'playback' rings through Silent mode but pauses other
  // audio. That trade-off is a user choice, so it is a setting (default: ambient).
  setRingInSilent(enabled) {
    this.ringInSilent = Boolean(enabled);
    if (typeof navigator === 'undefined' || !('audioSession' in navigator)) return;
    try {
      navigator.audioSession.type = this.ringInSilent ? 'playback' : 'auto';
    } catch (_) {}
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

// --- ICLOUD SHARE SHEET BACKUP & JSON IMPORT ---
export const backupTools = {
  async exportJSONFile(cleanState) {
    const envelope = {
      app: 'IronPulse',
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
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

  // Accepts the export envelope (older files with a checksum field still import)
  // or a bare state object.
  parseImportedJSON(rawText) {
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (_) {
      throw new Error('Selected file is not valid JSON');
    }

    const state = parsed && parsed.app === 'IronPulse' ? parsed.state : parsed;
    if (!isValidStateObject(state)) {
      throw new Error('Unrecognized IronPulse backup format');
    }
    state.liveSession = null;
    return state;
  }
};
