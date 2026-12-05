import {
  BODY_REGIONS,
  EQUIPMENT_RULES,
  EXERCISE_LIBRARY
} from './workouts.js';

export const KG_TO_LB = 2.20462262;

export function snapToStep(value, step) {
  if (!step || step <= 0) return Math.round(value);
  const snapped = Math.round(value / step) * step;
  return Number(Math.max(0, snapped).toFixed(2));
}

// --- BODY GUARD SAFE SWAP RESOLVER ---
export function seedUsedExerciseIds(exerciseIds, guards) {
  return new Set(
    exerciseIds
      .map((id) => EXERCISE_LIBRARY[id])
      .filter((ex) => ex && !guards.some((g) => Boolean(ex.swaps?.[g])))
      .map((ex) => ex.id)
  );
}

export function resolveSafeExercise(baseExerciseId, usedIdsInSession, guards) {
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

// --- WEIGHT TARGET RESOLUTION ---
export function resolveExerciseWeight(exerciseId, readinessMode, gap, unit, memory) {
  const ex = EXERCISE_LIBRARY[exerciseId];
  if (!ex) {
    return { weight: 0, step: 0, weighted: false, badge: null, modulated: false, base: 0 };
  }

  const rule = EQUIPMENT_RULES[ex.equipment] || { stepKg: 0, stepLb: 0, weighted: false };
  if (!rule.weighted) {
    return { weight: 0, step: 0, weighted: false, badge: null, modulated: false, base: 0 };
  }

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

// --- WEIGHT MEMORY WRITE RULE ---
export function buildExerciseMemory(prev, item, feelRating, unit) {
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

  return {
    weightKg,
    weightLb,
    lastUnit: unit,
    lastFeel: feelRating || prev.lastFeel || 'solid',
    lastReps: item.reps || prev.lastReps || null,
    updatedAt: Date.now()
  };
}
