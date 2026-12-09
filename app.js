import {
  createApp,
  ref,
  reactive,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  toRaw
} from 'vue';

import { PROGRAM_SESSIONS, BODY_REGIONS, LEG_PRESS_PLATES } from './workouts.js';

import {
  STALE_GUARD_MS,
  calendarDaysBetween,
  computeGapAnalysis,
  compileSessionPlan,
  buildExerciseMemory,
  summariseSession
} from './logic.js';

import { storage, audioEngine, wakeLockManager, backupTools, isStandalonePWA } from './engine.js';

function createDefaultState() {
  return {
    schemaVersion: 1,
    currentSessionIndex: 0,
    cycleCount: 1,
    totalCompletedSessions: 0,
    lastCompletedAt: null,
    lastBackupSessionCount: 0,
    dismissedInstallHint: false,
    readiness: 'steady', // 'low' | 'steady' | 'charged'
    expressMode: false,
    bodyGuards: {
      lowerBack: null,
      shoulder: null,
      knees: null,
      wrists: null
    },
    settings: {
      unit: 'kg', // 'kg' | 'lb'
      audioMode: 'chimes', // 'chimes' | 'coach' | 'silent'
      ringInSilent: false,
      voiceRate: 1.0,
      sledWeightKg: 45,
      sledWeightLb: 100
    },
    exerciseMemory: {},
    history: [],
    liveSession: null,
    updatedAt: Date.now()
  };
}

function clonePlain(obj) {
  return JSON.parse(JSON.stringify(toRaw(obj)));
}

function floorToHour(ts) {
  return ts - (ts % 3600000);
}

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatDurationCompact(totalSeconds) {
  const mins = Math.max(1, Math.round(totalSeconds / 60));
  return `${mins} min`;
}

function formatHistoryExercises(entry) {
  if (!Array.isArray(entry.exercises)) return '';
  return entry.exercises
    .map((ex) => {
      if (ex.minutes) return `${ex.name} ${ex.minutes}m`;
      return ex.weight > 0 ? `${ex.name} ${ex.weight}${ex.unit} ×${ex.sets}` : `${ex.name} ×${ex.sets}`;
    })
    .join(' · ');
}

const App = {
  props: {
    saved: { type: Object, default: null }
  },

  setup(props) {
    const state = reactive(createDefaultState());
    const storagePersisted = ref(false);
    const standalone = ref(isStandalonePWA());

    // Overlays & ephemeral UI state
    const activeSheet = ref(null); // null | 'queue' | 'settings' | 'bodyguard' | 'cues' | 'history'
    const previewOffset = ref(0);
    const skippedRecoveryFromIndex = ref(null);
    const showElapsedClock = ref(false);
    const lastReceipt = ref(null);
    const toast = ref(null);

    // Timer clock: only advanced while a session timer exists (see heartbeat below).
    const nowTick = ref(Date.now());
    // Coarse clock for the deck (gap + stale-guard checks): changes at most once an hour.
    const hourClock = ref(floorToHour(Date.now()));

    let heartbeatId = null;
    let hourClockId = null;
    let toastTimeoutId = null;
    let saveDebounceId = null;

    function showToast(message, tone = 'neutral', durationMs = 2600) {
      if (toastTimeoutId) clearTimeout(toastTimeoutId);
      toast.value = { message, tone };
      toastTimeoutId = setTimeout(() => {
        toast.value = null;
      }, durationMs);
    }

    function saveNow() {
      if (saveDebounceId) {
        clearTimeout(saveDebounceId);
        saveDebounceId = null;
      }
      state.updatedAt = Date.now();
      storage.save(clonePlain(state));
    }

    function scheduleSave(immediate = false) {
      if (immediate) {
        saveNow();
        return;
      }
      if (saveDebounceId) clearTimeout(saveDebounceId);
      saveDebounceId = setTimeout(saveNow, 120);
    }

    function hydrateIntoReactiveState(loaded) {
      const defaults = createDefaultState();
      Object.assign(state, defaults, loaded, {
        bodyGuards: { ...defaults.bodyGuards, ...(loaded.bodyGuards || {}) },
        settings: { ...defaults.settings, ...(loaded.settings || {}) },
        exerciseMemory: { ...(loaded.exerciseMemory || {}) },
        history: Array.isArray(loaded.history) ? loaded.history : []
      });
      if (state.liveSession && !Array.isArray(state.liveSession.items)) {
        state.liveSession = null;
      }
      audioEngine.setMode(state.settings.audioMode);
      audioEngine.setVoiceRate(state.settings.voiceRate);
      audioEngine.setRingInSilent(state.settings.ringInSilent);
    }

    // Hydrate synchronously before the first render (no flash of default state).
    if (props.saved) hydrateIntoReactiveState(props.saved);

    // Screen is derived from data, so it can never point at a session that no longer exists.
    const screen = computed(() =>
      state.liveSession ? 'session' : lastReceipt.value ? 'receipt' : 'deck'
    );

    // --- BODY GUARD HELPERS ---
    const activeGuardIds = computed(() =>
      BODY_REGIONS.map((r) => r.id).filter((id) => Boolean(state.bodyGuards[id]))
    );

    const activeGuardLabels = computed(() =>
      BODY_REGIONS.filter((r) => Boolean(state.bodyGuards[r.id])).map((r) => r.shortLabel)
    );

    const staleGuardIds = computed(() => {
      const now = hourClock.value;
      return BODY_REGIONS.filter((r) => {
        const ts = state.bodyGuards[r.id];
        return ts && now - ts >= STALE_GUARD_MS;
      }).map((r) => r.label);
    });

    function toggleBodyGuard(regionId) {
      audioEngine.unlock();
      audioEngine.playCue('tap');
      state.bodyGuards[regionId] = state.bodyGuards[regionId] ? null : Date.now();
      scheduleSave(true);
    }

    function clearAllBodyGuards() {
      audioEngine.unlock();
      audioEngine.playCue('tap');
      BODY_REGIONS.forEach((r) => {
        state.bodyGuards[r.id] = null;
      });
      scheduleSave(true);
      showToast('All joint guards cleared', 'emerald');
    }

    function keepStaleBodyGuards() {
      const refreshed = Date.now();
      BODY_REGIONS.forEach((r) => {
        if (state.bodyGuards[r.id]) state.bodyGuards[r.id] = refreshed;
      });
      scheduleSave(true);
      showToast('Body guards kept active for 72h', 'neutral');
    }

    // --- GAP-AWARENESS INTELLIGENCE ---
    const gapAnalysis = computed(() =>
      computeGapAnalysis(state.lastCompletedAt, hourClock.value, state.currentSessionIndex)
    );

    function applySmartRecoverySkipIfNeeded() {
      const daysOff = calendarDaysBetween(state.lastCompletedAt, Date.now());
      if (daysOff === null || daysOff < 3) return;
      const queued = PROGRAM_SESSIONS[state.currentSessionIndex];
      if (queued && queued.focus === 'recovery') {
        skippedRecoveryFromIndex.value = state.currentSessionIndex;
        state.currentSessionIndex = (state.currentSessionIndex + 1) % PROGRAM_SESSIONS.length;
        scheduleSave(true);
      }
    }

    function undoRecoverySkip() {
      if (skippedRecoveryFromIndex.value === null) return;
      state.currentSessionIndex = skippedRecoveryFromIndex.value;
      previewOffset.value = 0;
      skippedRecoveryFromIndex.value = null;
      scheduleSave(true);
    }

    function resetToPrimerSession() {
      audioEngine.unlock();
      audioEngine.playCue('tap');
      state.currentSessionIndex = 0;
      previewOffset.value = 0;
      scheduleSave(true);
      showToast('Queued Session 1 Full-Body Primer', 'emerald');
    }

    // --- AUTOREGULATED SESSION COMPILER ---
    const viewedSessionIndex = computed(() => {
      const len = PROGRAM_SESSIONS.length;
      return (((state.currentSessionIndex + previewOffset.value) % len) + len) % len;
    });

    const compiledPreview = computed(() =>
      compileSessionPlan(PROGRAM_SESSIONS[viewedSessionIndex.value], {
        readiness: state.readiness,
        express: state.expressMode,
        gap: gapAnalysis.value,
        guards: activeGuardIds.value,
        unit: state.settings.unit,
        exerciseMemory: state.exerciseMemory
      })
    );

    // Honest minutes for the Short option, from the same compiler.
    const expressMinutes = computed(
      () =>
        compileSessionPlan(PROGRAM_SESSIONS[viewedSessionIndex.value], {
          readiness: state.readiness,
          express: true,
          gap: gapAnalysis.value,
          guards: activeGuardIds.value,
          unit: state.settings.unit,
          exerciseMemory: state.exerciseMemory
        }).estMinutes
    );

    const planChangeNote = computed(() => {
      const notes = [];
      if (state.readiness === 'low') notes.push('Tired: 2 sets each, lighter weights, intervals become easy steady cardio');
      if (state.readiness === 'charged') notes.push('Strong: an extra set or round where it’s safe');
      if (state.expressMode) notes.push('Short: extras dropped, shorter rests and warm-up');
      return notes.join(' · ');
    });

    function cyclePreviewSession(delta) {
      audioEngine.unlock();
      audioEngine.playCue('tap');
      previewOffset.value += delta;
    }

    function selectPreviewAsCurrent() {
      state.currentSessionIndex = viewedSessionIndex.value;
      previewOffset.value = 0;
      scheduleSave(true);
    }

    function setReadiness(mode) {
      audioEngine.unlock();
      audioEngine.playCue('tap');
      state.readiness = mode;
      scheduleSave(false);
    }

    function toggleExpressMode() {
      audioEngine.unlock();
      audioEngine.playCue('tap');
      state.expressMode = !state.expressMode;
      scheduleSave(false);
    }

    // --- ACTIVE SESSION ENGINE ---
    const activeSession = computed(() => state.liveSession);

    const currentItem = computed(() => {
      const sess = state.liveSession;
      if (!sess) return null;
      return sess.items[sess.activeIndex] || null;
    });

    // Derived from saved data, so it survives reloads, parking and queue jumps.
    const awaitingFeelPrompt = computed(() => {
      const it = currentItem.value;
      return Boolean(
        it && it.mode === 'strength' && it.weighted && it.completedSets.length >= it.sets
      );
    });

    // Block bottom-control taps briefly whenever those controls change meaning.
    const dockLocked = ref(false);
    let dockLockId = null;
    const dockState = computed(() => {
      const s = state.liveSession;
      if (!s) return '';
      return [
        s.activeIndex,
        currentItem.value?.completedSets?.length ?? 0,
        s.timer?.kind ?? 'none',
        awaitingFeelPrompt.value
      ].join('|');
    });
    watch(dockState, () => {
      dockLocked.value = true;
      clearTimeout(dockLockId);
      dockLockId = setTimeout(() => {
        dockLocked.value = false;
      }, 450);
    });

    // What the bar at the bottom of the workout screen shows.
    const stageCue = computed(() => {
      const it = currentItem.value;
      if (!it) return null;
      const t = state.liveSession?.timer;
      const notStarted = it.mode === 'strength' ? it.completedSets.length === 0 && !t : !t;
      if (it.setup && notStarted) return { label: 'Setup', text: it.setup };
      if (it.mode === 'intervals' && t?.kind === 'interval-rest' && it.cues[1]) {
        return { label: 'Easy phase', text: it.cues[1] };
      }
      return { label: 'Form', text: it.cues[0] };
    });

    const repDisplay = computed(() => {
      const it = currentItem.value;
      if (!it) return null;
      if (it.holdSec > 0) return { value: `${it.holdSec}s`, unit: 'hold' };
      const [count, per] = String(it.reps).split(' / ');
      return { value: count.replace('-', '–'), unit: per ? `reps each ${per}` : 'reps' };
    });

    // Outdoor walk: turnaround and finish times, readable from the lock screen clock.
    const walkTimes = computed(() => {
      const it = currentItem.value;
      const t = state.liveSession?.timer;
      if (!it || it.equipment !== 'outdoor' || !t || t.kind !== 'steady' || t.paused) return null;
      const fmt = (ms) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      return { turn: fmt(t.endTime - t.totalMs / 2), done: fmt(t.endTime) };
    });

    const hasLoggedWork = computed(() =>
      Boolean(
        state.liveSession?.items.some((it) => it.status === 'completed' || it.completedSets.length > 0)
      )
    );

    const upNextItem = computed(() => {
      const sess = state.liveSession;
      if (!sess) return null;
      for (let i = sess.activeIndex + 1; i < sess.items.length; i++) {
        if (sess.items[i].status === 'pending') return sess.items[i];
      }
      return sess.items.find((it, idx) => idx !== sess.activeIndex && it.status === 'parked') || null;
    });

    const sessionProgressPct = computed(() => {
      const sess = state.liveSession;
      if (!sess || sess.items.length === 0) return 0;
      const done = sess.items.filter((it) => it.status === 'completed' || it.status === 'skipped').length;
      return Math.round((done / sess.items.length) * 100);
    });

    const activeTimerRemainingSec = computed(() => {
      const timer = state.liveSession?.timer;
      if (!timer) return 0;
      if (timer.paused) {
        return Math.max(0, Math.ceil(timer.remainingMs / 1000));
      }
      return Math.max(0, Math.ceil((timer.endTime - nowTick.value) / 1000));
    });

    const activeTimerProgressPct = computed(() => {
      const timer = state.liveSession?.timer;
      if (!timer || !timer.totalMs) return 0;
      const remMs = timer.paused ? timer.remainingMs : Math.max(0, timer.endTime - nowTick.value);
      const elapsedPct = ((timer.totalMs - remMs) / timer.totalMs) * 100;
      return Math.min(100, Math.max(0, elapsedPct));
    });

    const activeSteadyDisplayClock = computed(() => {
      const timer = state.liveSession?.timer;
      if (!timer) {
        return formatClock(currentItem.value?.durationSec || 0);
      }
      const remSec = activeTimerRemainingSec.value;
      if (!showElapsedClock.value) {
        return formatClock(remSec);
      }
      const totalSec = Math.round(timer.totalMs / 1000);
      return formatClock(Math.max(0, totalSec - remSec));
    });

    // Ambient OLED color state
    const ambientTone = computed(() => {
      if (screen.value !== 'session' || !state.liveSession) {
        return state.readiness === 'low' ? 'ice' : 'emerald';
      }
      const timer = state.liveSession.timer;
      const item = currentItem.value;
      if (timer?.kind === 'rest' || timer?.kind === 'interval-rest') return 'amber';
      if (timer?.kind === 'interval-work' || item?.category === 'power') return 'coral';
      if (item?.category === 'recovery') return 'ice';
      return 'emerald';
    });

    // Leg Press Plate Calculator
    const legPressBreakdown = computed(() => {
      const item = currentItem.value;
      if (!item || item.equipment !== 'legpress') return null;

      const unit = state.settings.unit;
      const sled = unit === 'kg' ? state.settings.sledWeightKg : state.settings.sledWeightLb;
      const total = item.workingWeight || 0;

      if (total <= sled) {
        return `Empty sled (${sled} ${unit})`;
      }

      let perSide = (total - sled) / 2;
      const plates = LEG_PRESS_PLATES[unit] || LEG_PRESS_PLATES.kg;
      const counts = [];

      for (const p of plates) {
        const count = Math.floor((perSide + 0.001) / p);
        if (count > 0) {
          counts.push(`${count}×${p}`);
          perSide = Number((perSide - count * p).toFixed(2));
        }
      }

      if (counts.length === 0) {
        return `Empty sled (${sled} ${unit})`;
      }
      const remainderNote = perSide >= 0.5 ? ` (+${perSide}${unit})` : '';
      return `Per side: ${counts.join(' · ')} ${unit}${remainderNote}`;
    });

    // --- STARTING & RUNNING A SESSION ---
    function startWorkoutSession() {
      audioEngine.unlock();
      audioEngine.setMode(state.settings.audioMode);
      audioEngine.setVoiceRate(state.settings.voiceRate);

      if (previewOffset.value !== 0) {
        selectPreviewAsCurrent();
      }

      const plan = compiledPreview.value;
      if (plan.items.length === 0) {
        showToast('No safe exercises with the active guards', 'amber');
        return;
      }
      skippedRecoveryFromIndex.value = null;
      lastReceipt.value = null;

      const unit = state.settings.unit;
      const liveItems = plan.items.map((it, index) => ({
        ...it,
        status: index === 0 ? 'active' : 'pending',
        currentSet: 1,
        workingWeight: it.targetWeight,
        unit,
        completedSets: [],
        actualDurationSec: 0,
        feel: null
      }));

      state.liveSession = {
        startedAt: Date.now(),
        sessionIndex: plan.sessionIndex,
        sessionId: plan.sessionId,
        sessionNumber: plan.sessionNumber,
        title: plan.title,
        subtitle: plan.subtitle,
        closerVoice: plan.closerVoice,
        readiness: plan.readiness,
        expressMode: plan.expressMode,
        unit,
        activeIndex: 0,
        items: liveItems,
        timer: null
      };

      showElapsedClock.value = false;

      audioEngine.playCue('start');
      audioEngine.speak(liveItems[0].voiceCue, true);

      scheduleSave(true);
    }

    function adjustWorkingWeight(deltaSteps) {
      const item = currentItem.value;
      if (!item || !item.weighted) return;
      audioEngine.unlock();
      audioEngine.playCue('tap');
      const step = item.weightStep || (state.settings.unit === 'kg' ? 2.5 : 5);
      item.workingWeight = Math.max(0, Number((item.workingWeight + deltaSteps * step).toFixed(2)));
      scheduleSave(false);
    }

    // --- STRENGTH & ISOMETRIC HOLD FLOW ---
    function startHoldTimer() {
      const sess = state.liveSession;
      const item = currentItem.value;
      if (!sess || !item || !item.holdSec) return;

      audioEngine.unlock();
      audioEngine.playCue('tap');
      audioEngine.speak('Get into position', true);

      const leadMs = 10000;
      sess.timer = {
        kind: 'hold-leadin',
        endTime: Date.now() + leadMs,
        totalMs: leadMs,
        paused: false,
        remainingMs: leadMs,
        lastPipSec: null,
        holdTargetSec: item.holdSec
      };
      scheduleSave(true);
    }

    function completeStrengthSet() {
      const sess = state.liveSession;
      const item = currentItem.value;
      if (!sess || !item) return;
      // All sets already logged (e.g. after a reload): never record a duplicate set.
      if (item.completedSets.length >= item.sets) return;

      audioEngine.unlock();
      sess.timer = null;

      item.completedSets.push({
        setNumber: item.currentSet,
        weight: item.workingWeight,
        unit: item.unit,
        reps: item.reps,
        completedAt: Date.now()
      });

      if (item.currentSet < item.sets) {
        audioEngine.playCue('rest');
        audioEngine.speak(`Rest ${item.restSec} seconds`, true);
        const restMs = item.restSec * 1000;
        sess.timer = {
          kind: 'rest',
          endTime: Date.now() + restMs,
          totalMs: restMs,
          paused: false,
          remainingMs: restMs,
          lastPipSec: null
        };
        item.currentSet += 1;
        scheduleSave(true);
      } else {
        audioEngine.playCue('start');
        if (item.weighted) {
          // awaitingFeelPrompt is now true (derived from completedSets).
          scheduleSave(true);
        } else {
          finalizeCurrentItem('solid');
        }
      }
    }

    function submitExerciseFeel(feel) {
      if (!awaitingFeelPrompt.value) return;
      audioEngine.unlock();
      audioEngine.playCue('tap');
      finalizeCurrentItem(feel);
    }

    function adjustActiveTimerSeconds(deltaSec) {
      const timer = state.liveSession?.timer;
      if (!timer) return;
      audioEngine.unlock();
      audioEngine.playCue('tap');

      const deltaMs = deltaSec * 1000;
      if (timer.paused) {
        timer.remainingMs = Math.max(1000, timer.remainingMs + deltaMs);
      } else {
        timer.endTime = Math.max(Date.now() + 1000, timer.endTime + deltaMs);
      }
      timer.totalMs = Math.max(timer.totalMs, timer.paused ? timer.remainingMs : timer.endTime - Date.now());
      scheduleSave(true);
    }

    function skipRestTimer() {
      const sess = state.liveSession;
      if (!sess || sess.timer?.kind !== 'rest') return;
      audioEngine.unlock();
      audioEngine.playCue('restOver');
      sess.timer = null;
      scheduleSave(true);
    }

    // --- INTERVALS & STEADY CARDIO FLOW ---
    function startIntervalsEngine() {
      const sess = state.liveSession;
      const item = currentItem.value;
      if (!sess || !item) return;

      audioEngine.unlock();
      audioEngine.playCue('tap');
      audioEngine.speak('Starting in 3', true);

      sess.timer = {
        kind: 'interval-leadin',
        round: 1,
        totalRounds: item.rounds,
        workMs: item.workSec * 1000,
        restMs: item.intervalRestSec * 1000,
        workLabel: item.workLabel,
        restLabel: item.restLabel,
        endTime: Date.now() + 3000,
        totalMs: 3000,
        paused: false,
        remainingMs: 3000,
        startedAt: Date.now(),
        lastPipSec: null
      };
      scheduleSave(true);
    }

    function skipIntervalPhase() {
      const sess = state.liveSession;
      const timer = sess?.timer;
      if (!sess || !timer) return;
      audioEngine.unlock();
      timer.paused = false;
      timer.endTime = Date.now() - 1;
      processTimerTick(Date.now());
    }

    function startSteadyEngine() {
      const sess = state.liveSession;
      const item = currentItem.value;
      if (!sess || !item) return;

      audioEngine.unlock();
      audioEngine.playCue('start');
      audioEngine.speak(`${item.voiceCue} started`, true);

      const totalMs = item.durationSec * 1000;
      sess.timer = {
        kind: 'steady',
        startedAt: Date.now(),
        endTime: Date.now() + totalMs,
        totalMs,
        paused: false,
        remainingMs: totalMs,
        lastPipSec: null
      };
      scheduleSave(true);
    }

    function toggleTimerPause() {
      const timer = state.liveSession?.timer;
      if (!timer) return;
      audioEngine.unlock();
      audioEngine.playCue('tap');

      if (!timer.paused) {
        timer.remainingMs = Math.max(0, timer.endTime - Date.now());
        timer.paused = true;
        audioEngine.stopAll();
      } else {
        timer.endTime = Date.now() + timer.remainingMs;
        timer.paused = false;
        timer.lastPipSec = null;
      }
      scheduleSave(true);
    }

    function finishTimedExerciseNow() {
      const sess = state.liveSession;
      const item = currentItem.value;
      if (!sess || !item) return;

      audioEngine.unlock();
      if (sess.timer?.startedAt) {
        item.actualDurationSec = Math.max(10, Math.round((Date.now() - sess.timer.startedAt) / 1000));
      } else {
        item.actualDurationSec = item.durationSec || 0;
      }
      sess.timer = null;
      finalizeCurrentItem('solid');
    }

    // --- QUEUE ROUTING, PARK & SWAP ---
    function finalizeCurrentItem(feelRating = 'solid') {
      const sess = state.liveSession;
      const item = currentItem.value;
      if (!sess || !item) return;

      item.feel = feelRating;
      item.status = 'completed';
      // Weight memory is written exactly once per exercise, here.
      const nextMemory = buildExerciseMemory(state.exerciseMemory[item.exerciseId], item, feelRating);
      if (nextMemory) state.exerciseMemory[item.exerciseId] = nextMemory;
      sess.timer = null;

      const nextIdx = findNextRunnableIndex(sess);
      if (nextIdx !== -1) {
        sess.activeIndex = nextIdx;
        sess.items[nextIdx].status = 'active';
        showElapsedClock.value = false;
        audioEngine.playCue('start');
        audioEngine.speak(`Next, ${sess.items[nextIdx].voiceCue}`, true);
        scheduleSave(true);
      } else {
        completeEntireSession();
      }
    }

    function findNextRunnableIndex(sess) {
      for (let i = sess.activeIndex + 1; i < sess.items.length; i++) {
        if (sess.items[i].status === 'pending') return i;
      }
      const parkedIdx = sess.items.findIndex((it) => it.status === 'parked');
      if (parkedIdx !== -1) return parkedIdx;

      return sess.items.findIndex((it) => it.status === 'pending');
    }

    function parkCurrentExercise() {
      const sess = state.liveSession;
      const item = currentItem.value;
      if (!sess || !item) return;

      const candidateIdx = sess.items.findIndex(
        (it, idx) => idx !== sess.activeIndex && (it.status === 'pending' || it.status === 'parked')
      );
      if (candidateIdx === -1) {
        showToast('Nothing else left. Skip it from Up next instead.', 'neutral');
        return;
      }

      audioEngine.unlock();
      audioEngine.playCue('tap');
      sess.timer = null;
      item.status = 'parked';

      sess.activeIndex = candidateIdx;
      sess.items[candidateIdx].status = 'active';
      audioEngine.speak(`Later. Moving to ${sess.items[candidateIdx].voiceCue}`, true);
      showToast(`Moved ${item.name} to later`, 'amber');
      scheduleSave(true);
    }

    function skipCurrentExercise() {
      const sess = state.liveSession;
      const item = currentItem.value;
      if (!sess || !item) return;
      audioEngine.unlock();
      audioEngine.playCue('tap');
      sess.timer = null;
      item.status = 'skipped';
      activeSheet.value = null;
      const nextIdx = findNextRunnableIndex(sess);
      if (nextIdx === -1) {
        completeEntireSession();
        return;
      }
      sess.activeIndex = nextIdx;
      sess.items[nextIdx].status = 'active';
      showElapsedClock.value = false;
      audioEngine.speak(`Next, ${sess.items[nextIdx].voiceCue}`, true);
      scheduleSave(true);
    }

    function jumpToQueueItem(targetIndex) {
      const sess = state.liveSession;
      if (!sess || targetIndex === sess.activeIndex) {
        activeSheet.value = null;
        return;
      }

      const target = sess.items[targetIndex];
      if (!target || target.status === 'completed' || target.status === 'skipped') return;

      audioEngine.unlock();
      audioEngine.playCue('tap');

      const current = sess.items[sess.activeIndex];
      if (current && current.status === 'active') {
        current.status = 'parked';
      }

      sess.timer = null;
      sess.activeIndex = targetIndex;
      target.status = 'active';
      activeSheet.value = null;

      audioEngine.speak(target.voiceCue, true);
      scheduleSave(true);
    }

    // --- SESSION COMPLETION & RECEIPT ---
    function completeEntireSession() {
      const sess = state.liveSession;
      if (!sess) return;

      const finishedAt = Date.now();
      const { durationMin, totalSets, totalVolume, exercises } = summariseSession(sess, finishedAt);

      state.totalCompletedSessions += 1;
      state.lastCompletedAt = finishedAt;
      hourClock.value = floorToHour(finishedAt);

      const nextIndex = (sess.sessionIndex + 1) % PROGRAM_SESSIONS.length;
      if (nextIndex === 0) {
        state.cycleCount += 1;
      }
      state.currentSessionIndex = nextIndex;
      previewOffset.value = 0;
      // Readiness is a same-day input: the next session starts from Steady again.
      state.readiness = 'steady';

      const summary = {
        id: `${sess.sessionId}_${finishedAt}`,
        sessionNumber: sess.sessionNumber,
        title: sess.title,
        readiness: sess.readiness,
        expressMode: sess.expressMode,
        durationMin,
        totalSets,
        totalVolume,
        unit: sess.unit || state.settings.unit,
        completedAt: finishedAt,
        cycleCount: state.cycleCount,
        exercises,
        promptBackup: state.totalCompletedSessions - state.lastBackupSessionCount >= 5
      };

      // Full history is kept (~400 bytes per session).
      state.history.unshift(summary);

      lastReceipt.value = summary;
      state.liveSession = null;

      audioEngine.playCue('complete');
      audioEngine.speak(sess.closerVoice || 'Session complete', true);
      scheduleSave(true);
    }

    function finishWorkoutNow() {
      activeSheet.value = null;
      audioEngine.unlock();
      completeEntireSession(); // saves history, advances the program, shows the receipt
    }

    function discardWorkout() {
      if (!window.confirm('Discard this workout? It won’t count as a session.')) return;
      audioEngine.unlock();
      audioEngine.stopAll();
      state.liveSession = null;
      activeSheet.value = null;
      scheduleSave(true);
      showToast('Workout discarded', 'neutral');
    }

    function closeReceiptToDeck() {
      audioEngine.unlock();
      audioEngine.playCue('tap');
      lastReceipt.value = null;
    }

    // --- DRIFT-FREE TIMER HEARTBEAT (200ms, only while a timer exists) ---
    function processTimerTick(now) {
      nowTick.value = now;
      const sess = state.liveSession;
      const timer = sess?.timer;
      if (!sess || !timer || timer.paused) return;

      const remMs = timer.endTime - now;
      const remSec = Math.ceil(remMs / 1000);

      if (remSec >= 1 && remSec <= 3 && timer.lastPipSec !== remSec) {
        timer.lastPipSec = remSec;
        audioEngine.playCue('pip');
      }

      if (remMs > 0) return;

      // Handle timer phase completion with background catch-up safety
      if (timer.kind === 'rest') {
        sess.timer = null;
        audioEngine.playCue('restOver');
        const item = currentItem.value;
        audioEngine.speak(`Set ${item?.currentSet || ''} ready`, true);
        scheduleSave(true);
        return;
      }

      if (timer.kind === 'hold-leadin') {
        const holdMs = timer.holdTargetSec * 1000;
        audioEngine.playCue('start');
        audioEngine.speak('Hold', true);
        sess.timer = {
          kind: 'hold',
          endTime: now + holdMs,
          totalMs: holdMs,
          paused: false,
          remainingMs: holdMs,
          lastPipSec: null
        };
        scheduleSave(true);
        return;
      }

      if (timer.kind === 'hold') {
        completeStrengthSet();
        return;
      }

      if (timer.kind === 'steady') {
        finishTimedExerciseNow();
        return;
      }

      if (
        timer.kind === 'interval-leadin' ||
        timer.kind === 'interval-work' ||
        timer.kind === 'interval-rest'
      ) {
        advanceIntervalTimeline(sess, now);
      }
    }

    function advanceIntervalTimeline(sess, now) {
      let guard = 0;
      while (sess.timer && !sess.timer.paused && sess.timer.endTime <= now && guard < 40) {
        guard++;
        const t = sess.timer;
        const overdueMs = now - t.endTime;
        const shouldAudiblyAlert = overdueMs < 2500;

        if (t.kind === 'interval-leadin') {
          t.kind = 'interval-work';
          t.totalMs = t.workMs;
          t.endTime = t.endTime + t.workMs;
          t.lastPipSec = null;
          if (shouldAudiblyAlert) {
            audioEngine.playCue('sprint');
            audioEngine.speak(`Round 1, ${t.workLabel}`, true);
          }
        } else if (t.kind === 'interval-work') {
          t.kind = 'interval-rest';
          t.totalMs = t.restMs;
          t.endTime = t.endTime + t.restMs;
          t.lastPipSec = null;
          if (shouldAudiblyAlert) {
            audioEngine.playCue('rest');
            const label = t.round === t.totalRounds ? 'Final cool down' : t.restLabel;
            audioEngine.speak(label, true);
          }
        } else if (t.kind === 'interval-rest') {
          if (t.round < t.totalRounds) {
            t.round += 1;
            t.kind = 'interval-work';
            t.totalMs = t.workMs;
            t.endTime = t.endTime + t.workMs;
            t.lastPipSec = null;
            if (shouldAudiblyAlert) {
              audioEngine.playCue('sprint');
              audioEngine.speak(`Round ${t.round}, ${t.workLabel}`, true);
            }
          } else {
            finishTimedExerciseNow();
            return;
          }
        }
      }
      scheduleSave(true);
    }

    function startHeartbeat() {
      if (heartbeatId) return;
      nowTick.value = Date.now();
      heartbeatId = setInterval(() => processTimerTick(Date.now()), 200);
    }

    function stopHeartbeat() {
      if (heartbeatId) clearInterval(heartbeatId);
      heartbeatId = null;
    }

    watch(
      () => Boolean(state.liveSession?.timer),
      (running) => (running ? startHeartbeat() : stopHeartbeat()),
      { immediate: true }
    );

    // Wake lock follows the live session however it starts or ends (finish, exit, restore),
    // except outdoors, where the phone goes in a pocket.
    watch(
      () => Boolean(state.liveSession) && currentItem.value?.equipment !== 'outdoor',
      (hold) => (hold ? wakeLockManager.acquire() : wakeLockManager.release()),
      { immediate: true }
    );
    watch(
      () => Boolean(state.liveSession),
      (live) => {
        if (!live) activeSheet.value = null;
      },
      { immediate: true }
    );

    // --- SETTINGS & BACKUP ACTIONS ---
    function cycleAudioMode() {
      audioEngine.unlock();
      const order = ['chimes', 'silent', 'coach'];
      const next = order[(order.indexOf(state.settings.audioMode) + 1) % order.length];
      state.settings.audioMode = next;
      audioEngine.setMode(next);
      if (next !== 'silent') audioEngine.playCue('tap');
      if (next === 'coach') audioEngine.speak('Coach active', true);
      scheduleSave(true);
    }

    function setAudioMode(mode) {
      audioEngine.unlock();
      state.settings.audioMode = mode;
      audioEngine.setMode(mode);
      if (mode !== 'silent') audioEngine.playCue('tap');
      scheduleSave(true);
    }

    function toggleRingInSilent() {
      state.settings.ringInSilent = !state.settings.ringInSilent;
      audioEngine.setRingInSilent(state.settings.ringInSilent);
      audioEngine.unlock();
      audioEngine.playCue('tap');
      scheduleSave(true);
    }

    function setUnit(unit) {
      audioEngine.unlock();
      audioEngine.playCue('tap');
      state.settings.unit = unit;
      scheduleSave(true);
    }

    async function triggerICloudFileBackup() {
      audioEngine.unlock();
      try {
        const clean = clonePlain(state);
        clean.liveSession = null;
        const shared = await backupTools.exportJSONFile(clean);
        if (shared) {
          state.lastBackupSessionCount = state.totalCompletedSessions;
          if (lastReceipt.value) lastReceipt.value.promptBackup = false;
          scheduleSave(true);
          showToast('Backup saved', 'emerald');
        }
      } catch (err) {
        if (err?.name !== 'AbortError') {
          showToast('Backup canceled or unavailable', 'amber');
        }
      }
    }

    async function handleBackupFileImport(event) {
      const file = event.target?.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = backupTools.parseImportedJSON(text);
        hydrateIntoReactiveState(parsed);
        event.target.value = '';
        activeSheet.value = null;
        scheduleSave(true);
        showToast('iCloud JSON backup restored', 'emerald');
      } catch (err) {
        event.target.value = '';
        showToast(err.message || 'Invalid backup file', 'amber');
      }
    }

    function dismissStandaloneBanner() {
      state.dismissedInstallHint = true;
      scheduleSave(true);
    }

    // --- LIFECYCLE & EMERGENCY FLUSH ---
    function handleVisibilityOrPageHide() {
      if (document.visibilityState === 'hidden') {
        saveNow(); // synchronous localStorage write: completes before suspension
      } else if (document.visibilityState === 'visible') {
        standalone.value = isStandalonePWA();
        hourClock.value = floorToHour(Date.now());
        processTimerTick(Date.now());
      }
    }

    watch(
      () => [state.settings.sledWeightKg, state.settings.sledWeightLb, state.settings.voiceRate],
      () => {
        audioEngine.setVoiceRate(state.settings.voiceRate);
        scheduleSave(false);
      }
    );

    onMounted(async () => {
      if (state.liveSession) {
        processTimerTick(Date.now());
      } else {
        applySmartRecoverySkipIfNeeded();
      }

      hourClockId = setInterval(() => {
        hourClock.value = floorToHour(Date.now()); // only triggers a render when the hour changes
      }, 60000);

      document.addEventListener('visibilitychange', handleVisibilityOrPageHide);
      window.addEventListener('pagehide', handleVisibilityOrPageHide);

      storagePersisted.value = await storage.requestPersistence();
    });

    onBeforeUnmount(() => {
      stopHeartbeat();
      if (hourClockId) clearInterval(hourClockId);
      if (toastTimeoutId) clearTimeout(toastTimeoutId);
      if (saveDebounceId) clearTimeout(saveDebounceId);
      clearTimeout(dockLockId);
      document.removeEventListener('visibilitychange', handleVisibilityOrPageHide);
      window.removeEventListener('pagehide', handleVisibilityOrPageHide);
      wakeLockManager.release();
    });

    const showStandaloneHint = computed(() => !standalone.value && !state.dismissedInstallHint);

    return {
      // Constants & helpers
      BODY_REGIONS,
      PROGRAM_SESSIONS,
      formatClock,
      formatDurationCompact,
      formatHistoryExercises,

      // Reactive state
      state,
      storagePersisted,
      standalone,
      showStandaloneHint,
      screen,
      activeSheet,
      previewOffset,
      skippedRecoveryFromIndex,
      showElapsedClock,
      awaitingFeelPrompt,
      dockLocked,
      lastReceipt,
      toast,

      // Computed intelligence & active session views
      ambientTone,
      activeGuardIds,
      activeGuardLabels,
      staleGuardIds,
      gapAnalysis,
      compiledPreview,
      expressMinutes,
      planChangeNote,
      activeSession,
      currentItem,
      upNextItem,
      sessionProgressPct,
      activeTimerRemainingSec,
      activeTimerProgressPct,
      activeSteadyDisplayClock,
      legPressBreakdown,
      stageCue,
      repDisplay,
      walkTimes,
      hasLoggedWork,

      // Deck & readiness actions
      setReadiness,
      toggleExpressMode,
      cyclePreviewSession,
      undoRecoverySkip,
      resetToPrimerSession,
      toggleBodyGuard,
      clearAllBodyGuards,
      keepStaleBodyGuards,
      dismissStandaloneBanner,

      // Active workout actions
      startWorkoutSession,
      adjustWorkingWeight,
      startHoldTimer,
      completeStrengthSet,
      submitExerciseFeel,
      adjustActiveTimerSeconds,
      skipRestTimer,
      startIntervalsEngine,
      skipIntervalPhase,
      startSteadyEngine,
      toggleTimerPause,
      finishTimedExerciseNow,
      parkCurrentExercise,
      jumpToQueueItem,
      skipCurrentExercise,
      finishWorkoutNow,
      discardWorkout,
      closeReceiptToDeck,

      // Settings & backup actions
      cycleAudioMode,
      setAudioMode,
      toggleRingInSilent,
      setUnit,
      triggerICloudFileBackup,
      handleBackupFileImport
    };
  }
};

async function bootstrap() {
  let saved = storage.load();
  if (!saved) {
    // One-time read of the previous IndexedDB copy (pre single-store builds).
    saved = await storage.loadLegacyIndexedDB();
    if (saved) storage.save(saved);
  }
  createApp(App, { saved }).mount('#app');
}

bootstrap();
