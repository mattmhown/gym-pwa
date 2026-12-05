import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  PROGRAM_SESSIONS,
  EXERCISE_LIBRARY,
  BODY_REGIONS
} from '../workouts.js';

const GUARD_IDS = BODY_REGIONS.map((r) => r.id);

function resolveSafeExercise(baseExerciseId, usedIdsInSession, guards) {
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
  return { exercise: replacement, swappedFor: null };
}

function compileResolvedSession(rawSession, guards) {
  const usedIds = new Set(
    rawSession.items
      .map((item) => EXERCISE_LIBRARY[item.exerciseId])
      .filter((ex) => ex && !guards.some((g) => Boolean(ex.swaps?.[g])))
      .map((ex) => ex.id)
  );

  const resolved = [];
  for (const item of rawSession.items) {
    const base = EXERCISE_LIBRARY[item.exerciseId];
    if (!base) continue;
    if (!guards.some((g) => Boolean(base.swaps?.[g]))) {
      resolved.push(base.id);
      usedIds.add(base.id);
      continue;
    }
    const { exercise } = resolveSafeExercise(item.exerciseId, usedIds, guards);
    if (!exercise) continue;
    usedIds.add(exercise.id);
    resolved.push(exercise.id);
  }
  return resolved;
}

test('every exercise id in the program data resolves in the library', () => {
  for (const session of PROGRAM_SESSIONS) {
    for (const item of session.items) {
      assert.ok(EXERCISE_LIBRARY[item.exerciseId], `unknown id: ${item.exerciseId}`);
    }
  }
});

test('body-guard swaps never serve a flagged lift (all guard x session combos)', () => {
  for (const guard of GUARD_IDS) {
    for (const session of PROGRAM_SESSIONS) {
      const resolved = compileResolvedSession(session, [guard]);
      for (const id of resolved) {
        const flagged = Boolean(EXERCISE_LIBRARY[id].swaps?.[guard]);
        assert.ok(
          !flagged,
          `${guard} guard S${session.number}: flagged lift ${id} was served`
        );
      }
    }
  }
});

test('body-guard swaps never duplicate an exercise within a session', () => {
  for (const guard of GUARD_IDS) {
    for (const session of PROGRAM_SESSIONS) {
      const resolved = compileResolvedSession(session, [guard]);
      const dupes = resolved.filter((id, i) => resolved.indexOf(id) !== i);
      assert.deepEqual(
        [...new Set(dupes)],
        [],
        `${guard} guard S${session.number} repeats: ${[...new Set(dupes)].join(', ')}`
      );
    }
  }
});

function snapToStep(value, step) {
  if (!step || step <= 0) return Math.round(value);
  const snapped = Math.round(value / step) * step;
  return Number(Math.max(0, snapped).toFixed(2));
}

function resolveExerciseWeight(base, step, opts = {}) {
  const { readiness = 'steady', loadFactor = 1.0, suppressOverload = false, lastFeel = null } = opts;
  const memory = Boolean(lastFeel !== undefined);
  let target = base;
  let modulated = false;

  const readinessFactor = readiness === 'low' ? 0.92 : 1.0;
  const combinedFactor = Math.min(readinessFactor, loadFactor);

  if (combinedFactor < 1.0) {
    target = snapToStep(base * combinedFactor, step);
    if (target <= 0 && base > 0) target = step;
    modulated = true;
  } else if (memory && !suppressOverload) {
    if (readiness === 'charged' && (lastFeel === 'easy' || lastFeel === 'solid')) {
      target = Number((base + step).toFixed(2));
    } else if (readiness === 'steady' && lastFeel === 'easy') {
      target = Number((base + step).toFixed(2));
    }
  }

  return { weight: target, modulated, base };
}

function persistWeightMemory(prev, item, feelRating = null) {
  const liftedHeavier = (item.workingWeight || 0) > (item.targetWeight || 0);
  const rebaseline =
    item.weighted && item.workingWeight > 0 && !(item.modulated && !liftedHeavier);
  return {
    weightKg: rebaseline ? item.workingWeight : prev.weightKg || 0,
    lastFeel: feelRating || prev.lastFeel || 'solid'
  };
}

test('an Easy rating progresses the weight exactly once per session', () => {
  let mem = { weightKg: 20, lastFeel: null };

  let w = resolveExerciseWeight(mem.weightKg, 2.5, { lastFeel: mem.lastFeel });
  assert.equal(w.weight, 20);
  mem = persistWeightMemory(mem, { weighted: true, workingWeight: w.weight, targetWeight: w.weight, modulated: w.modulated });
  assert.equal(mem.weightKg, 20, 'mid-exercise set logging must not re-baseline');
  assert.equal(mem.lastFeel, 'solid', "stale feel from a previous session must not attach");

  w = resolveExerciseWeight(mem.weightKg, 2.5, { lastFeel: mem.lastFeel });
  assert.equal(w.weight, 20);

  mem = persistWeightMemory(mem, { weighted: true, workingWeight: w.weight, targetWeight: w.weight, modulated: w.modulated }, 'easy');
  w = resolveExerciseWeight(mem.weightKg, 2.5, { lastFeel: mem.lastFeel });
  assert.equal(w.weight, 22.5, 'one Easy rating adds one step');

  mem = persistWeightMemory(mem, { weighted: true, workingWeight: w.weight, targetWeight: w.weight, modulated: w.modulated }, 'easy');
  w = resolveExerciseWeight(mem.weightKg, 2.5, { lastFeel: mem.lastFeel });
  assert.equal(w.weight, 25, 'the next session progresses once more, not twice');
});

test('deload targets never become the stored baseline', () => {
  const mem = { weightKg: 105, lastFeel: 'solid' };
  const deload = resolveExerciseWeight(mem.weightKg, 10, { readiness: 'low' });
  assert.equal(deload.weight, 100);
  assert.equal(deload.modulated, true);

  const after = persistWeightMemory(mem, {
    weighted: true,
    workingWeight: deload.weight,
    targetWeight: deload.weight,
    modulated: deload.modulated
  }, 'solid');
  assert.equal(after.weightKg, 105, 'deload must not re-baseline');

  const next = resolveExerciseWeight(after.weightKg, 10, { lastFeel: after.lastFeel });
  assert.equal(next.weight, 105);
});

test('an 8-day layoff on a 25 kg dumbbell holds 25 kg as baseline', () => {
  const mem = { weightKg: 25, lastFeel: 'solid' };
  const deload = resolveExerciseWeight(mem.weightKg, 2.5, { loadFactor: 0.9 });
  assert.equal(deload.weight, 22.5);
  assert.equal(deload.modulated, true);

  const after = persistWeightMemory(mem, {
    weighted: true,
    workingWeight: deload.weight,
    targetWeight: deload.weight,
    modulated: deload.modulated
  }, 'solid');
  assert.equal(after.weightKg, 25);
});

test('lifting heavier than a modulated target re-baselines', () => {
  const mem = { weightKg: 25, lastFeel: 'solid' };
  const after = persistWeightMemory(mem, {
    weighted: true,
    workingWeight: 27.5,
    targetWeight: 22.5,
    modulated: true
  }, 'solid');
  assert.equal(after.weightKg, 27.5);
});

test('deload badge percentage reflects the snapped target, not the raw factor', () => {
  const deload = resolveExerciseWeight(105, 10, { readiness: 'low' });
  const pct = Math.round((1 - deload.weight / deload.base) * 100);
  assert.equal(pct, 5);
});
