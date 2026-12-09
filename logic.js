// Pure training logic: no Vue, no DOM, no storage. Imported by app.js and by test/logic.test.mjs.
import {
  BODY_REGIONS,
  EQUIPMENT_RULES,
  EXERCISE_LIBRARY,
  PROGRAM_SESSIONS
} from './workouts.js';

export const KG_TO_LB = 2.20462262;
export const STALE_GUARD_MS = 72 * 60 * 60 * 1000;
const MAX_SWAP_DEPTH = 4;
const DEFAULT_STOP_IF = {
  strength: 'Sharp pain, or pain in a joint. Muscle burn and shaking are normal.',
  cardio: 'Chest pain or tightness, feeling dizzy or faint, or breathlessness that doesn’t settle within a minute of slowing down. Stop for today.'
};

export function snapToStep(value, step) {
  if (!step || step <= 0) return Math.round(value);
  const snapped = Math.round(value / step) * step;
  return Number(Math.max(0, snapped).toFixed(2));
}

export function startOfLocalDay(timestamp) {
  const d = new Date(timestamp);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function calendarDaysBetween(earlierTs, laterTs) {
  if (!earlierTs) return null;
  const diffMs = startOfLocalDay(laterTs) - startOfLocalDay(earlierTs);
  return Math.max(0, Math.round(diffMs / 86400000));
}

// --- GAP-AWARENESS ---
export function computeGapAnalysis(lastCompletedAt, now, currentSessionIndex) {
  const daysOff = calendarDaysBetween(lastCompletedAt, now);

  if (daysOff === null) {
    return {
      status: 'fresh',
      daysOff: 0,
      badge: 'Cycle 1 · Ready',
      headline: 'First session',
      detail: 'These are test weights. After set 1, adjust with − or +.',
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
      headline: 'Done for today',
      detail: 'In your first weeks, rest a day between weight sessions. Walks are fine any day.',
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
      headline: `${daysOff} days since your last session`,
      detail: 'Same weights as last time. No increases today.',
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
      headline: 'Welcome back',
      detail: 'After a break: one set fewer and about 8% lighter today.',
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
    headline: 'Welcome back',
    detail: 'Long break: one set fewer and about 10% lighter today.',
    loadFactor: 0.9,
    setDelta: -1,
    suppressOverload: true,
    recommendResetToFirst: currentSessionIndex !== 0
  };
}

// --- BODY GUARD SAFE SWAP RESOLVER ---
export function flaggedRegions(exercise, guards) {
  if (!exercise || !exercise.swaps) return [];
  return guards.filter((g) => Boolean(exercise.swaps[g]));
}

// Breadth-first over the swap graph: returns the first candidate (in the author's
// preference order) that is clean for every active guard and not already in the
// session. Returns exercise: null when no such candidate exists, so the caller can
// drop the slot instead of serving a flagged lift or a duplicate.
export function resolveSafeExercise(baseExerciseId, usedIds, guards) {
  const original = EXERCISE_LIBRARY[baseExerciseId];
  if (!original) return { exercise: null, swappedFor: null };

  const triggers = flaggedRegions(original, guards);
  if (triggers.length === 0) return { exercise: original, swappedFor: null };

  const regionMeta = BODY_REGIONS.find((r) => r.id === triggers[0]);
  const swappedFor = regionMeta?.shortLabel || triggers[0];

  const visited = new Set([baseExerciseId]);
  let frontier = [original];
  for (let depth = 0; depth < MAX_SWAP_DEPTH && frontier.length > 0; depth++) {
    const next = [];
    for (const ex of frontier) {
      for (const region of flaggedRegions(ex, guards)) {
        for (const candId of [].concat(ex.swaps[region])) {
          if (visited.has(candId)) continue;
          visited.add(candId);
          const cand = EXERCISE_LIBRARY[candId];
          if (!cand) continue;
          if (flaggedRegions(cand, guards).length > 0) {
            next.push(cand);
          } else if (!usedIds.has(candId)) {
            return { exercise: cand, swappedFor };
          }
        }
      }
    }
    frontier = next;
  }

  return { exercise: null, swappedFor };
}

// --- WEIGHT TARGET RESOLUTION ---
export function resolveExerciseWeight(exerciseId, readinessMode, gap, unit, memory) {
  const none = { weight: 0, step: 0, weighted: false, badge: null, base: 0, modulated: false };
  const ex = EXERCISE_LIBRARY[exerciseId];
  if (!ex) return none;

  const rule = EQUIPMENT_RULES[ex.equipment] || { stepKg: 0, stepLb: 0, weighted: false };
  if (!rule.weighted) return none;

  const step = unit === 'kg' ? rule.stepKg : rule.stepLb;

  let base = 0;
  if (memory) {
    base =
      unit === 'kg'
        ? memory.weightKg
        : memory.weightLb ?? snapToStep(memory.weightKg * KG_TO_LB, step);
  } else if (ex.defaultKg > 0) {
    base = unit === 'kg' ? ex.defaultKg : snapToStep(ex.defaultKg * KG_TO_LB, step);
  }

  if (!(base > 0)) {
    return { weight: 0, step, weighted: true, badge: 'Set starting load', base: 0, modulated: false };
  }

  let target = base;
  let modulated = false;
  let badge = memory ? `Last: ${base}${unit}` : 'First time · test weight';

  const readinessFactor = readinessMode === 'low' ? 0.92 : 1.0;
  const combinedFactor = Math.min(readinessFactor, gap.loadFactor);

  if (combinedFactor < 1.0) {
    let deloaded = snapToStep(base * combinedFactor, step);
    if (deloaded <= 0) deloaded = step;
    // Coarse equipment steps can round a deload away entirely; only call it a
    // deload when the load actually drops, and report the real percentage.
    if (deloaded < base) {
      target = deloaded;
      modulated = true;
      badge = `-${Math.round((1 - deloaded / base) * 100)}% Deload`;
    }
  } else if (memory && !gap.suppressOverload) {
    if (
      readinessMode === 'charged' &&
      (memory.lastFeel === 'easy' || memory.lastFeel === 'solid')
    ) {
      target = Number((base + step).toFixed(2));
      badge = `+${step}${unit} (Strong day)`;
    } else if (readinessMode === 'steady' && memory.lastFeel === 'easy') {
      target = Number((base + step).toFixed(2));
      badge = `+${step}${unit} (Easy last time)`;
    }
  }

  return { weight: target, step, weighted: true, badge, base, modulated };
}

// --- WEIGHT MEMORY WRITE RULE ---
// Called once per exercise when it is finalized. Returns null when memory should
// stay as it is (unweighted, or no weight lifted).
export function buildExerciseMemory(prev, item, feelRating) {
  if (!item.weighted || !(item.workingWeight > 0)) return null;

  const step = item.weightStep || 0;
  let weight = item.workingWeight;
  let lastFeel = feelRating || 'solid';

  if (lastFeel === 'fail') {
    // Couldn't finish: next time starts one step lighter.
    weight = Math.max(step, Number((weight - step).toFixed(2)));
  } else if (item.weightModulated && weight <= (item.baseWeight || 0)) {
    // Lighter day (Tired, or back after a break): keep the normal weight, and
    // don't let "easy" at a lighter weight count as easy at the normal weight.
    weight = item.baseWeight;
    if (lastFeel === 'easy') lastFeel = 'solid';
  }

  const unit = item.unit;
  let weightKg;
  let weightLb;
  if (unit === 'kg') {
    weightKg = weight;
    weightLb = snapToStep(weight * KG_TO_LB, EQUIPMENT_RULES[item.equipment]?.stepLb || 5);
  } else {
    weightLb = weight;
    weightKg = snapToStep(weight / KG_TO_LB, EQUIPMENT_RULES[item.equipment]?.stepKg || 2.5);
  }

  return { weightKg, weightLb, lastUnit: unit, lastFeel, updatedAt: Date.now() };
}

// --- AUTOREGULATED SESSION COMPILER ---
// ctx: { readiness, express, gap, guards, unit, exerciseMemory }
export function compileSessionPlan(rawSession, ctx) {
  const { readiness, express, gap, guards, unit, exerciseMemory } = ctx;
  let trimmedAccessories = 0;

  const sourceItems = rawSession.items.filter((item) => {
    if (express && rawSession.items.length >= 5 && item.priority === 'accessory') {
      trimmedAccessories++;
      return false;
    }
    return true;
  });

  // Exercises that will be served as-is are reserved up front, so a swap earlier
  // in the session can never pick an exercise that is already scheduled later.
  const usedIds = new Set(
    sourceItems
      .map((item) => item.exerciseId)
      .filter((id) => EXERCISE_LIBRARY[id] && flaggedRegions(EXERCISE_LIBRARY[id], guards).length === 0)
  );

  let droppedSwaps = 0;
  const items = [];

  for (const item of sourceItems) {
    const { exercise, swappedFor } = resolveSafeExercise(item.exerciseId, usedIds, guards);
    if (!exercise) {
      droppedSwaps++;
      continue;
    }
    usedIds.add(exercise.id);
    items.push(compileItem(item, exercise, swappedFor, items.length, { readiness, express, gap, unit, exerciseMemory }));
  }

  const totalEstSeconds = items.reduce((acc, it) => acc + it.estSeconds, 0);

  return {
    sessionId: rawSession.id,
    sessionNumber: rawSession.number,
    sessionIndex: PROGRAM_SESSIONS.findIndex((s) => s.id === rawSession.id),
    week: rawSession.week,
    title: rawSession.title,
    subtitle: rawSession.subtitle,
    focus: rawSession.focus,
    closerVoice: rawSession.closerVoice,
    readiness,
    expressMode: express,
    trimmedAccessories,
    droppedSwaps,
    estMinutes: Math.max(8, Math.round(totalEstSeconds / 60)),
    items
  };
}

function compileItem(item, exercise, swappedFor, slotIndex, { readiness, express, gap, unit, exerciseMemory }) {
  const basePrescription = swappedFor
    ? { ...item, ...(exercise.defaultPrescription || {}) }
    : { ...item };

  let effectiveMode = exercise.mode;
  let sets = basePrescription.sets || 1;
  const reps = basePrescription.reps || '';
  let restSec = basePrescription.restSec || 60;
  const holdSec = basePrescription.holdSec || exercise.holdSec || 0;
  let durationSec = basePrescription.durationSec || 600;
  let rounds = basePrescription.rounds || 5;
  const workSec = basePrescription.workSec || 60;
  const intervalRestSec = basePrescription.restSec || 120;
  const workLabel = basePrescription.workLabel || 'High Effort';
  const restLabel = basePrescription.restLabel || 'Moderate Pace';
  let adaptationNote = swappedFor ? `Swapped · sore ${swappedFor.toLowerCase()}` : null;

  const memory = exerciseMemory[exercise.id];
  const firstTime = Boolean(EQUIPMENT_RULES[exercise.equipment]?.weighted) && !memory;

  if (effectiveMode === 'strength') {
    if (readiness === 'low') {
      sets = Math.min(sets, 2);
    } else if (gap.setDelta < 0) {
      sets = Math.max(2, sets + gap.setDelta);
    } else if (readiness === 'charged' && gap.daysOff <= 2 && !express && item.canAddChargedSet && !firstTime) {
      sets = sets + 1;
      adaptationNote = adaptationNote || '+1 set';
    }

    if (firstTime) {
      sets = Math.min(sets, 2);
      adaptationNote = adaptationNote || 'First time · 2 sets';
    }

    if (express) {
      restSec = Math.max(40, restSec - 15);
    } else if (readiness === 'charged' && item.priority === 'primary') {
      restSec = restSec + 15;
    }
  } else if (effectiveMode === 'intervals') {
    const rawTotalSec = rounds * (workSec + intervalRestSec);
    if (readiness === 'low') {
      effectiveMode = 'steady';
      durationSec = Math.max(360, Math.round((rawTotalSec * 0.65) / 60) * 60);
      adaptationNote = 'Tired · easy steady pace';
    } else if (express) {
      rounds = Math.max(3, rounds - 1);
    } else if (readiness === 'charged' && gap.daysOff <= 2) {
      rounds = rounds + 1;
      adaptationNote = adaptationNote || '+1 round';
    }
  } else if (effectiveMode === 'steady') {
    if (item.priority === 'warmup') {
      if (express) durationSec = Math.min(durationSec, 240);
      else if (readiness === 'low') durationSec = Math.min(durationSec, 300);
    } else if (express) {
      durationSec = Math.max(600, Math.round((durationSec * 0.65) / 300) * 300);
    } else if (readiness === 'low') {
      durationSec = Math.max(600, Math.round((durationSec * 0.75) / 300) * 300);
    }
  }

  const weightInfo = resolveExerciseWeight(exercise.id, readiness, gap, unit, memory);

  let estSeconds;
  if (effectiveMode === 'strength') {
    const workPerSet = holdSec > 0 ? holdSec + 8 : 42;
    estSeconds = sets * workPerSet + Math.max(0, sets - 1) * restSec + 35;
  } else if (effectiveMode === 'intervals') {
    estSeconds = rounds * (workSec + intervalRestSec) + 20;
  } else {
    estSeconds = durationSec;
  }

  return {
    slotIndex,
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
    baseWeight: weightInfo.base,
    weightModulated: weightInfo.modulated,
    weightStep: weightInfo.step,
    weighted: weightInfo.weighted,
    weightBadge: weightInfo.badge,
    adaptationNote,
    swappedFor,
    firstTime,
    setup: exercise.setup || null,
    stopIf: exercise.stopIf || (exercise.mode === 'strength' ? DEFAULT_STOP_IF.strength : DEFAULT_STOP_IF.cardio),
    cues: exercise.cues,
    voiceCue: exercise.voiceCue,
    estSeconds
  };
}

// --- SESSION SUMMARY (history entry) ---
export function summariseSession(sess, finishedAt) {
  let totalSets = 0;
  let totalVolume = 0;
  const exercises = [];

  for (const it of sess.items) {
    if (it.completedSets.length > 0) {
      totalSets += it.completedSets.length;
      let topWeight = 0;
      for (const s of it.completedSets) {
        const parsedReps = parseInt(String(s.reps), 10) || 10;
        if (s.weight > 0) {
          const multiplier = it.equipment === 'dumbbell' ? 2 : 1;
          totalVolume += s.weight * multiplier * parsedReps;
          topWeight = Math.max(topWeight, s.weight);
        }
      }
      exercises.push({
        id: it.exerciseId,
        name: it.name,
        sets: it.completedSets.length,
        reps: it.reps,
        weight: topWeight,
        unit: it.unit,
        feel: it.feel
      });
    } else if (it.status === 'completed') {
      totalSets += 1;
      exercises.push({
        id: it.exerciseId,
        name: it.name,
        minutes: Math.max(1, Math.round((it.actualDurationSec || it.durationSec || 0) / 60))
      });
    }
  }

  return {
    durationMin: Math.max(1, Math.round((finishedAt - sess.startedAt) / 60000)),
    totalSets,
    totalVolume: Math.round(totalVolume),
    exercises
  };
}
