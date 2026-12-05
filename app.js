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

import {
  PROGRAM_SESSIONS,
  EXERCISE_LIBRARY,
  BODY_REGIONS,
  EQUIPMENT_RULES,
  LEG_PRESS_PLATES
} from './workouts.js';

import {
  storageEngine,
  audioEngine,
  wakeLockManager,
  backupTools,
  isStandalonePWA
} from './engine.js';

const KG_TO_LB = 2.20462262;
const STALE_GUARD_MS = 72 * 60 * 60 * 1000;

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

function startOfLocalDay(timestamp) {
  const d = new Date(timestamp);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function calendarDaysBetween(earlierTs, laterTs) {
  if (!earlierTs) return null;
  const diffMs = startOfLocalDay(laterTs) - startOfLocalDay(earlierTs);
  return Math.max(0, Math.round(diffMs / 86400000));
}

function snapToStep(value, step) {
  if (!step || step <= 0) return Math.round(value);
  const snapped = Math.round(value / step) * step;
  return Number(Math.max(0, snapped).toFixed(2));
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

const App = {
  props: {
    saved: { type: Object, default: null },
    persisted: { type: Boolean, default: false }
  },
  setup(props) {
    const state = reactive(createDefaultState());
    const isHydrated = ref(false);
    const storagePersisted = ref(props.persisted === true);
    const standalone = ref(isStandalonePWA());

    // Navigation & overlays
    const screen = ref('deck'); // 'deck' | 'session' | 'receipt'
    const activeSheet = ref(null); // null | 'queue' | 'settings' | 'bodyguard' | 'cues' | 'history'
    const previewOffset = ref(0);
    const skippedRecoveryFromIndex = ref(null);

    // Ephemeral UI state
    const nowTick = ref(Date.now());
    const showElapsedClock = ref(false);
    const lastReceipt = ref(null);
    const recoveryInput = ref('');
    const toast = ref(null);

    let tickIntervalId = null;
    let toastTimeoutId = null;
    let saveDebounceId = null;

    if (props.saved) {
      hydrateIntoReactiveState(props.saved);
    }
    isHydrated.value = true;

    function showToast(message, tone = 'neutral', durationMs = 2600) {
      if (toastTimeoutId) clearTimeout(toastTimeoutId);
      toast.value = { message, tone };
      toastTimeoutId = setTimeout(() => {
        toast.value = null;
      }, durationMs);
    }

    function scheduleSave(immediate = false) {
      if (!isHydrated.value) return;
      state.updatedAt = Date.now();
      if (saveDebounceId) clearTimeout(saveDebounceId);
      if (immediate) {
        storageEngine.saveState(clonePlain(state));
        return;
      }
      saveDebounceId = setTimeout(() => {
        storageEngine.saveState(clonePlain(state));
      }, 120);
    }

    // --- BODY GUARD HELPERS ---
    const activeGuardIds = computed(() =>
      BODY_REGIONS.map((r) => r.id).filter((id) => Boolean(state.bodyGuards[id]))
    );

    const activeGuardLabels = computed(() =>
      BODY_REGIONS.filter((r) => Boolean(state.bodyGuards[r.id])).map((r) => r.shortLabel)
    );

    const staleGuardIds = computed(() => {
      const hourBucket = Math.floor(nowTick.value / 3600000);
      return BODY_REGIONS.filter((r) => {
        const ts = state.bodyGuards[r.id];
        return ts && hourBucket * 3600000 - ts >= STALE_GUARD_MS;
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
    const todayKey = computed(() => startOfLocalDay(nowTick.value));

    const gapAnalysis = computed(() => {
      const daysOff = calendarDaysBetween(state.lastCompletedAt, todayKey.value);

      if (daysOff === null) {
        return {
          status: 'fresh',
          daysOff: 0,
          badge: 'Cycle 1 · Ready',
          headline: 'Calibrated & Ready',
          detail: 'Weights adapt after every session. Pick today’s readiness below.',
          loadFactor: 1.0,
          setDelta: 0,
          suppressOverload: false,
          recommendResetToFirst: false
        };
      }

      if (daysOff === 0) {
        return {
          status: 'trained-today',
          daysOff: 0,
          badge: 'Logged Today',
          headline: 'Session Complete Today',
          detail: 'Next session is queued below whenever you return.',
          loadFactor: 1.0,
          setDelta: 0,
          suppressOverload: false,
          recommendResetToFirst: false
        };
      }

      if (daysOff <= 2) {
        return {
          status: 'in-rhythm',
          daysOff,
          badge: `In Rhythm · ${daysOff}d rest`,
          headline: 'Optimal Recovery Window',
          detail: 'Tendons and CNS are primed for progressive overload.',
          loadFactor: 1.0,
          setDelta: 0,
          suppressOverload: false,
          recommendResetToFirst: false
        };
      }

      if (daysOff <= 5) {
        return {
          status: 'busy-week',
          daysOff,
          badge: `${daysOff}d Gap · Steady Hold`,
          headline: `${daysOff} Days Since Last Session`,
          detail: 'Weights held steady today so you step straight back into groove.',
          loadFactor: 1.0,
          setDelta: 0,
          suppressOverload: true,
          recommendResetToFirst: false
        };
      }

      if (daysOff <= 13) {
        return {
          status: 'rust-shake',
          daysOff,
          badge: `${daysOff}d Off · Smart Re-Entry`,
          headline: 'Smart Re-Entry Protection',
          detail: `Loads dialed toward ~${Math.round(0.925 * 100)}% and volume trimmed on longer lifts to prevent heavy soreness.`,
          loadFactor: 0.925,
          setDelta: -1,
          suppressOverload: true,
          recommendResetToFirst: false
        };
      }

      return {
        status: 'ramp-back',
        daysOff,
        badge: `${daysOff}d Off · Ramp-Back`,
        headline: 'Tendon Ramp-Back Active',
        detail: `Loads dialed to ${Math.round(0.9 * 100)}% with reduced volume to rebuild tissue tolerance safely.`,
        loadFactor: 0.9,
        setDelta: -1,
        suppressOverload: true,
        recommendResetToFirst: state.currentSessionIndex !== 0
      };
    });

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

    // --- WEIGHT & EQUIPMENT RESOLUTION ---
    function resolveExerciseWeight(exerciseId, readinessMode, gap) {
      const ex = EXERCISE_LIBRARY[exerciseId];
      if (!ex) return { weight: 0, step: 0, weighted: false, badge: null };

      const rule = EQUIPMENT_RULES[ex.equipment] || { stepKg: 0, stepLb: 0, weighted: false };
      if (!rule.weighted) {
        return { weight: 0, step: 0, weighted: false, badge: null };
      }

      const unit = state.settings.unit;
      const step = unit === 'kg' ? rule.stepKg : rule.stepLb;
      const memory = state.exerciseMemory[exerciseId];

      let base = 0;
      if (memory) {
        base =
          unit === 'kg'
            ? memory.weightKg
            : memory.weightLb ?? snapToStep(memory.weightKg * KG_TO_LB, step);
      } else if (ex.defaultKg > 0) {
        base = unit === 'kg' ? ex.defaultKg : snapToStep(ex.defaultKg * KG_TO_LB, step);
      }

      if (base <= 0) {
        return { weight: 0, step, weighted: true, badge: 'Set starting load', modulated: false, base: 0 };
      }

      let target = base;
      let badge = memory ? `Last: ${base}${unit}` : `Suggested: ${base}${unit}`;
      let modulated = false;

      const readinessFactor = readinessMode === 'low' ? 0.92 : 1.0;
      const combinedFactor = Math.min(readinessFactor, gap.loadFactor);

      if (combinedFactor < 1.0) {
        target = snapToStep(base * combinedFactor, step);
        if (target <= 0 && base > 0) target = step;
        modulated = true;
        const pct = Math.round((1 - target / base) * 100);
        badge = `-${pct}% Deload`;
      } else if (memory && !gap.suppressOverload) {
        if (
          readinessMode === 'charged' &&
          (memory.lastFeel === 'easy' || memory.lastFeel === 'solid')
        ) {
          target = Number((base + step).toFixed(2));
          badge = `+${step}${unit} Overload`;
        } else if (readinessMode === 'steady' && memory.lastFeel === 'easy') {
          target = Number((base + step).toFixed(2));
          badge = `+${step}${unit} (Easy last time)`;
        }
      }

      return { weight: target, step, weighted: true, badge, modulated, base };
    }

    // --- BODY GUARD SAFE SWAP RESOLVER ---
    function resolveSafeExercise(baseExerciseId, usedIdsInSession) {
      const guards = activeGuardIds.value;
      const original = EXERCISE_LIBRARY[baseExerciseId];
      if (!original || guards.length === 0) {
        return { exercise: original || null, swappedFor: null };
      }

      const triggeredRegion = guards.find((g) => Boolean(original.swaps?.[g]));
      if (!triggeredRegion) {
        return { exercise: original, swappedFor: null };
      }

      const resolveTransitively = (id, depth) => {
        const ex = EXERCISE_LIBRARY[id];
        if (!ex || depth > 3) return null;
        const region = guards.find((g) => Boolean(ex.swaps?.[g]));
        if (!region) {
          return usedIdsInSession.has(ex.id) ? null : ex;
        }
        const rawCandidates = ex.swaps[region];
        const candidates = Array.isArray(rawCandidates) ? rawCandidates : [rawCandidates];
        const nextId = candidates.find((c) => !usedIdsInSession.has(c)) ?? candidates[0];
        return resolveTransitively(nextId, depth + 1);
      };

      const replacement = resolveTransitively(baseExerciseId, 0);
      const regionMeta = BODY_REGIONS.find((r) => r.id === triggeredRegion);
      return {
        exercise: replacement,
        swappedFor:
          replacement && replacement.id !== original.id
            ? regionMeta?.shortLabel || triggeredRegion
            : null
      };
    }

    // --- AUTOREGULATED SESSION COMPILER ---
    const viewedSessionIndex = computed(() => {
      const len = PROGRAM_SESSIONS.length;
      return (((state.currentSessionIndex + previewOffset.value) % len) + len) % len;
    });

    const viewedRawSession = computed(() => PROGRAM_SESSIONS[viewedSessionIndex.value]);

    function compileSessionPlan(rawSession) {
      const readinessMode = state.readiness;
      const express = state.expressMode;
      const gap = gapAnalysis.value;
      const guards = activeGuardIds.value;
      let trimmedAccessories = 0;

      const sourceItems = rawSession.items.filter((item) => {
        if (express && rawSession.items.length >= 5 && item.priority === 'accessory') {
          trimmedAccessories++;
          return false;
        }
        return true;
      });

      const usedIds = new Set(
        sourceItems
          .map((item) => EXERCISE_LIBRARY[item.exerciseId])
          .filter((ex) => ex && !guards.some((g) => Boolean(ex.swaps?.[g])))
          .map((ex) => ex.id)
      );
      let droppedSwaps = 0;

      const compiledItems = [];
      sourceItems.forEach((item, idx) => {
        const { exercise, swappedFor } = resolveSafeExercise(item.exerciseId, usedIds);
        if (!exercise) {
          droppedSwaps++;
          return;
        }
        usedIds.add(exercise.id);

        const basePrescription = swappedFor
          ? { ...item, ...(exercise.defaultPrescription || {}) }
          : { ...item };

        let effectiveMode = exercise.mode;
        let sets = basePrescription.sets || 1;
        let reps = basePrescription.reps || '';
        let restSec = basePrescription.restSec || 60;
        let holdSec = basePrescription.holdSec || exercise.holdSec || 0;
        let durationSec = basePrescription.durationSec || 600;
        let rounds = basePrescription.rounds || 5;
        let workSec = basePrescription.workSec || 60;
        let intervalRestSec = basePrescription.restSec || 120;
        let workLabel = basePrescription.workLabel || 'High Effort';
        let restLabel = basePrescription.restLabel || 'Moderate Pace';
        let adaptationNote = swappedFor ? `${swappedFor} Guard Swap` : null;

        if (effectiveMode === 'strength') {
          if (readinessMode === 'low') {
            sets = Math.min(sets, 2);
          } else if (gap.setDelta < 0) {
            sets = Math.max(2, sets + gap.setDelta);
          } else if (
            readinessMode === 'charged' &&
            gap.daysOff <= 2 &&
            !express &&
            item.canAddChargedSet
          ) {
            sets = sets + 1;
            adaptationNote = adaptationNote || '+1 Top Set';
          }

          if (express) {
            restSec = Math.max(40, restSec - 15);
          } else if (readinessMode === 'charged' && item.priority === 'primary') {
            restSec = restSec + 15;
          }
        } else if (effectiveMode === 'intervals') {
          const rawTotalSec = rounds * (workSec + intervalRestSec);
          if (readinessMode === 'low') {
            effectiveMode = 'steady';
            durationSec = Math.max(360, Math.round((rawTotalSec * 0.65) / 60) * 60);
            adaptationNote = 'Low Tank · Smooth Zone 2';
          } else {
            if (express) {
              rounds = Math.max(3, rounds - 1);
            } else if (readinessMode === 'charged' && gap.daysOff <= 2) {
              rounds = rounds + 1;
              adaptationNote = adaptationNote || '+1 Sprint Round';
            }
          }
        } else if (effectiveMode === 'steady') {
          if (item.priority === 'warmup') {
            if (express) durationSec = Math.min(durationSec, 240);
            else if (readinessMode === 'low') durationSec = Math.min(durationSec, 300);
          } else {
            if (express) {
              durationSec = Math.max(600, Math.round((durationSec * 0.65) / 300) * 300);
            } else if (readinessMode === 'low') {
              durationSec = Math.max(600, Math.round((durationSec * 0.75) / 300) * 300);
            }
          }
        }

        const weightInfo = resolveExerciseWeight(exercise.id, readinessMode, gap);

        let estSeconds = 0;
        if (effectiveMode === 'strength') {
          const workPerSet = holdSec > 0 ? holdSec + 8 : 42;
          estSeconds = sets * workPerSet + Math.max(0, sets - 1) * restSec + 35;
        } else if (effectiveMode === 'intervals') {
          estSeconds = rounds * (workSec + intervalRestSec) + 20;
        } else {
          estSeconds = durationSec;
        }

        compiledItems.push({
          slotIndex: idx,
          originalExerciseId: item.exerciseId,
          exerciseId: exercise.id,
          name: exercise.name,
          category: exercise.category,
          equipment: exercise.equipment,
          equipmentLabel: EQUIPMENT_RULES[exercise.equipment]?.label || '',
          mode: effectiveMode,
          priority: item.priority,
          sets,
          reps,
          restSec,
          holdSec,
          durationSec,
          rounds,
          workSec,
          intervalRestSec,
          workLabel,
          restLabel,
          targetWeight: weightInfo.weight,
          weightStep: weightInfo.step,
          weighted: weightInfo.weighted,
          weightBadge: weightInfo.badge,
          modulated: weightInfo.modulated === true,
          adaptationNote,
          swappedFor,
          cues: exercise.cues,
          voiceCue: exercise.voiceCue,
          estSeconds
        });
      });

      const totalEstSeconds = compiledItems.reduce((acc, it) => acc + it.estSeconds, 0);

      return {
        sessionId: rawSession.id,
        sessionNumber: rawSession.number,
        sessionIndex: PROGRAM_SESSIONS.findIndex((s) => s.id === rawSession.id),
        week: rawSession.week,
        title: rawSession.title,
        subtitle: rawSession.subtitle,
        focus: rawSession.focus,
        closerVoice: rawSession.closerVoice,
        readiness: readinessMode,
        expressMode: express,
        trimmedAccessories,
        droppedSwaps,
        estMinutes: Math.max(8, Math.round(totalEstSeconds / 60)),
        items: compiledItems
      };
    }

    const compiledPreview = computed(() => compileSessionPlan(viewedRawSession.value));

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

    const awaitingFeelPrompt = computed(() => {
      const it = currentItem.value;
      return (
        !!it &&
        it.weighted &&
        it.status === 'active' &&
        it.completedSets.length >= it.sets
      );
    });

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
      const done = sess.items.filter((it) => it.status === 'completed').length;
      return Math.round((done / sess.items.length) * 100);
    });

    // Timer reactive computations driven by nowTick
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
        if (state.readiness === 'charged') return 'emerald';
        if (state.readiness === 'low') return 'ice';
        return 'emerald';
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
      skippedRecoveryFromIndex.value = null;

      const plan = compiledPreview.value;
      if (plan.droppedSwaps > 0) {
        showToast(
          `${plan.droppedSwaps} lift${plan.droppedSwaps > 1 ? 's' : ''} skipped — no joint-safe swap available`,
          'amber',
          3600
        );
      }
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
        activeIndex: 0,
        items: liveItems,
        timer: null
      };

      showElapsedClock.value = false;
      screen.value = 'session';
      wakeLockManager.acquire();

      audioEngine.playCue('start');
      const first = liveItems[0];
      if (first) {
        audioEngine.speak(first.voiceCue, true);
      }

      scheduleSave(true);
    }

    function adjustWorkingWeight(deltaSteps) {
      const item = currentItem.value;
      if (!item || !item.weighted) return;
      audioEngine.unlock();
      audioEngine.playCue('tap');
      const step = item.weightStep || (state.settings.unit === 'kg' ? 2.5 : 5);
      const next = Math.max(0, Number((item.workingWeight + deltaSteps * step).toFixed(2)));
      item.workingWeight = next;
      scheduleSave(false);
    }

    function persistWeightMemory(item, feelRating = null) {
      if (!item) return;
      const prev = state.exerciseMemory[item.exerciseId] || {};
      const unit = state.settings.unit;
      let weightKg = prev.weightKg || 0;
      let weightLb = prev.weightLb || 0;

      const liftedHeavier = (item.workingWeight || 0) > (item.targetWeight || 0);
      const rebaseline = item.weighted && item.workingWeight > 0 && !(item.modulated && !liftedHeavier);

      if (rebaseline) {
        if (unit === 'kg') {
          weightKg = item.workingWeight;
          const lbStep = EQUIPMENT_RULES[item.equipment]?.stepLb || 5;
          weightLb = snapToStep(item.workingWeight * KG_TO_LB, lbStep);
        } else {
          weightLb = item.workingWeight;
          const kgStep = EQUIPMENT_RULES[item.equipment]?.stepKg || 2.5;
          weightKg = snapToStep(item.workingWeight / KG_TO_LB, kgStep);
        }
      }

      state.exerciseMemory[item.exerciseId] = {
        weightKg,
        weightLb,
        lastUnit: unit,
        lastFeel: feelRating || prev.lastFeel || 'solid',
        lastReps: item.reps || prev.lastReps || null,
        updatedAt: Date.now()
      };
    }

    // --- STRENGTH & ISOMETRIC HOLD FLOW ---
    function startHoldTimer() {
      const sess = state.liveSession;
      const item = currentItem.value;
      if (!sess || !item || !item.holdSec) return;

      audioEngine.unlock();
      audioEngine.playCue('tap');
      audioEngine.speak('Get set, 3 seconds', true);

      const leadMs = 3000;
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
      if (item.completedSets.length >= item.sets) return;

      audioEngine.unlock();
      sess.timer = null;

      item.completedSets.push({
        setNumber: item.currentSet,
        weight: item.workingWeight,
        unit: state.settings.unit,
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
          scheduleSave(true);
        } else {
          finalizeCurrentItem('solid');
        }
      }
    }

    function submitExerciseFeel(feel) {
      const item = currentItem.value;
      if (!item) return;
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
      persistWeightMemory(item, feelRating);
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
        showToast('Only exercise remaining in queue', 'neutral');
        return;
      }

      audioEngine.unlock();
      audioEngine.playCue('tap');
      sess.timer = null;
      item.status = 'parked';

      sess.activeIndex = candidateIdx;
      sess.items[candidateIdx].status = 'active';
      audioEngine.speak(`Parked. Moving to ${sess.items[candidateIdx].voiceCue}`, true);
      showToast(`Parked ${item.name} for later`, 'amber');
      scheduleSave(true);
    }

    function jumpToQueueItem(targetIndex) {
      const sess = state.liveSession;
      if (!sess || targetIndex === sess.activeIndex) {
        activeSheet.value = null;
        return;
      }

      const target = sess.items[targetIndex];
      if (!target || target.status === 'completed') return;

      audioEngine.unlock();
      audioEngine.playCue('tap');

      const current = sess.items[sess.activeIndex];
      if (current && current.status === 'active') {
        current.status = current.completedSets.length > 0 ? 'parked' : 'parked';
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
      const durationMin = Math.max(1, Math.round((finishedAt - sess.startedAt) / 60000));
      const unit = state.settings.unit;

      let totalSets = 0;
      let totalVolume = 0;

      sess.items.forEach((it) => {
        if (it.completedSets.length > 0) {
          totalSets += it.completedSets.length;
          it.completedSets.forEach((s) => {
            const parsedReps = parseInt(String(s.reps), 10) || 10;
            if (s.weight > 0) {
              const multiplier = it.equipment === 'dumbbell' ? 2 : 1;
              totalVolume += s.weight * multiplier * parsedReps;
            }
          });
        } else if (it.status === 'completed') {
          totalSets += 1;
        }
      });

      state.totalCompletedSessions += 1;
      state.lastCompletedAt = finishedAt;

      const nextIndex = (sess.sessionIndex + 1) % PROGRAM_SESSIONS.length;
      if (nextIndex === 0) {
        state.cycleCount += 1;
      }
      state.currentSessionIndex = nextIndex;
      previewOffset.value = 0;

      const summary = {
        id: `${sess.sessionId}_${finishedAt}`,
        sessionNumber: sess.sessionNumber,
        title: sess.title,
        readiness: sess.readiness,
        expressMode: sess.expressMode,
        durationMin,
        totalSets,
        totalVolume: Math.round(totalVolume),
        unit,
        completedAt: finishedAt,
        cycleCount: state.cycleCount,
        promptBackup: state.totalCompletedSessions - state.lastBackupSessionCount >= 5
      };

      state.history.unshift(summary);
      if (state.history.length > 60) {
        state.history.length = 60;
      }

      lastReceipt.value = summary;
      state.liveSession = null;
      screen.value = 'receipt';

      audioEngine.playCue('complete');
      audioEngine.speak(sess.closerVoice || 'Session complete', true);
      wakeLockManager.release();
      scheduleSave(true);
    }

    function abortWorkoutSession() {
      audioEngine.unlock();
      audioEngine.stopAll();
      state.liveSession = null;
      activeSheet.value = null;
      screen.value = 'deck';
      wakeLockManager.release();
      scheduleSave(true);
      showToast('Session exited — logged sets kept, loads update on lift completion', 'neutral');
    }

    function closeReceiptToDeck() {
      audioEngine.unlock();
      audioEngine.playCue('tap');
      lastReceipt.value = null;
      screen.value = 'deck';
    }

    // --- DRIFT-FREE MASTER HEARTBEAT (200ms) ---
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

    // --- SETTINGS & 3-LAYER BACKUP ACTIONS ---
    function cycleAudioMode() {
      audioEngine.unlock();
      const order = ['chimes', 'coach', 'silent'];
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

    async function copyRecoveryCode() {
      audioEngine.unlock();
      try {
        const clean = clonePlain(state);
        clean.liveSession = null;
        const code = backupTools.encodeRecoveryCode(clean);
        await backupTools.copyText(code);
        state.lastBackupSessionCount = state.totalCompletedSessions;
        scheduleSave(true);
        showToast('Recovery code copied — paste in Apple Notes', 'emerald', 3200);
      } catch (_) {
        showToast('Could not copy recovery code', 'amber');
      }
    }

    const dataReplaceArmed = ref(false);
    let dataReplaceArmTimeoutId = null;

    function armDataReplace(event = null) {
      if (dataReplaceArmed.value) {
        dataReplaceArmed.value = false;
        if (dataReplaceArmTimeoutId) clearTimeout(dataReplaceArmTimeoutId);
        return true;
      }
      if (event) event.preventDefault();
      dataReplaceArmed.value = true;
      showToast('This replaces all data — tap again to confirm', 'amber', 4200);
      if (dataReplaceArmTimeoutId) clearTimeout(dataReplaceArmTimeoutId);
      dataReplaceArmTimeoutId = setTimeout(() => {
        dataReplaceArmed.value = false;
      }, 4000);
      return false;
    }

    function restoreFromRecoveryCode() {
      audioEngine.unlock();
      const raw = recoveryInput.value.trim();
      if (!raw) {
        showToast('Paste a recovery code first', 'amber');
        return;
      }
      try {
        const parsed = backupTools.decodeRecoveryCode(raw);
        hydrateIntoReactiveState(parsed);
        recoveryInput.value = '';
        activeSheet.value = null;
        scheduleSave(true);
        showToast('Workout history & weights restored', 'emerald');
      } catch (err) {
        showToast(err.message || 'Invalid recovery code', 'amber');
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

    function hydrateIntoReactiveState(loaded) {
      const defaults = createDefaultState();
      Object.assign(state, defaults, loaded, {
        bodyGuards: { ...defaults.bodyGuards, ...(loaded.bodyGuards || {}) },
        settings: { ...defaults.settings, ...(loaded.settings || {}) },
        exerciseMemory: { ...(loaded.exerciseMemory || {}) },
        history: Array.isArray(loaded.history) ? loaded.history : []
      });
      audioEngine.setMode(state.settings.audioMode);
      audioEngine.setVoiceRate(state.settings.voiceRate);
    }

    function handleRestoreFromRecoveryCode(event) {
      if (!armDataReplace(event)) return;
      restoreFromRecoveryCode();
    }

    function dismissStandaloneBanner() {
      state.dismissedInstallHint = true;
      scheduleSave(true);
    }

    // --- LIFECYCLE & EMERGENCY FLUSH ---
    function handleVisibilityOrPageHide() {
      if (document.visibilityState === 'hidden') {
        if (isHydrated.value) {
          state.updatedAt = Date.now();
          storageEngine.saveSyncSnapshot(clonePlain(state));
        }
      } else if (document.visibilityState === 'visible') {
        standalone.value = isStandalonePWA();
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

    watch(
      () => state.liveSession,
      (sess) => {
        if (!sess && screen.value === 'session') {
          screen.value = 'deck';
          activeSheet.value = null;
          wakeLockManager.release();
          audioEngine.stopAll();
        }
      }
    );

    onMounted(() => {
      if (state.liveSession && Array.isArray(state.liveSession.items)) {
        screen.value = 'session';
        wakeLockManager.acquire();
        processTimerTick(Date.now());
      } else {
        state.liveSession = null;
        applySmartRecoverySkipIfNeeded();
      }

      tickIntervalId = setInterval(() => {
        if (!state.liveSession?.timer) return;
        processTimerTick(Date.now());
      }, 200);

      document.addEventListener('visibilitychange', handleVisibilityOrPageHide);
      window.addEventListener('pagehide', handleVisibilityOrPageHide);
    });

    onBeforeUnmount(() => {
      if (tickIntervalId) clearInterval(tickIntervalId);
      if (toastTimeoutId) clearTimeout(toastTimeoutId);
      if (saveDebounceId) clearTimeout(saveDebounceId);
      document.removeEventListener('visibilitychange', handleVisibilityOrPageHide);
      window.removeEventListener('pagehide', handleVisibilityOrPageHide);
      wakeLockManager.release();
    });

    const showStandaloneHint = computed(
      () => isHydrated.value && !standalone.value && !state.dismissedInstallHint
    );

    return {
      // Constants & metadata
      BODY_REGIONS,
      PROGRAM_SESSIONS,
      formatClock,
      formatDurationCompact,

      // Reactive state
      state,
      isHydrated,
      storagePersisted,
      standalone,
      showStandaloneHint,
      screen,
      activeSheet,
      previewOffset,
      skippedRecoveryFromIndex,
      showElapsedClock,
      awaitingFeelPrompt,
      lastReceipt,
      recoveryInput,
      toast,
      dataReplaceArmed,

      // Computed intelligence & active session views
      ambientTone,
      activeGuardIds,
      activeGuardLabels,
      staleGuardIds,
      gapAnalysis,
      compiledPreview,
      activeSession,
      currentItem,
      upNextItem,
      sessionProgressPct,
      activeTimerRemainingSec,
      activeTimerProgressPct,
      activeSteadyDisplayClock,
      legPressBreakdown,

      // Deck & readiness actions
      setReadiness,
      toggleExpressMode,
      cyclePreviewSession,
      selectPreviewAsCurrent,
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
      abortWorkoutSession,
      closeReceiptToDeck,

      // Settings & backup actions
      cycleAudioMode,
      setAudioMode,
      setUnit,
      triggerICloudFileBackup,
      copyRecoveryCode,
      restoreFromRecoveryCode,
      handleRestoreFromRecoveryCode,
      armDataReplace,
      handleBackupFileImport
    };
  }
};

async function bootstrap() {
  await storageEngine.init();
  const saved = await storageEngine.loadState();
  createApp(App, { saved, persisted: storageEngine.persisted === true }).mount('#app');
}

bootstrap();
