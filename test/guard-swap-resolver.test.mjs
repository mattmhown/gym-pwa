import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  PROGRAM_SESSIONS,
  EXERCISE_LIBRARY,
  BODY_REGIONS
} from '../workouts.js';

import {
  buildExerciseMemory,
  resolveExerciseWeight,
  resolveSafeExercise,
  seedUsedExerciseIds
} from '../exercise-logic.js';

const GUARD_IDS = BODY_REGIONS.map((r) => r.id);
const STEADY_GAP = { loadFactor: 1.0, suppressOverload: false, daysOff: 0 };

function compileResolvedSession(rawSession, guards) {
  const usedIds = seedUsedExerciseIds(
    rawSession.items.map((item) => item.exerciseId),
    guards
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

test('exhausted swap chains drop the slot instead of duplicating', () => {
  const used = new Set(['glute_bridge_band', 'leg_press_high']);
  const { exercise } = resolveSafeExercise('db_rdl', used, ['lowerBack']);
  assert.equal(exercise, null);
});

test('an Easy rating progresses the weight exactly once per session', () => {
  let mem = { weightKg: 20, weightLb: 45, lastFeel: null };

  let w = resolveExerciseWeight('db_bench_press', 'steady', STEADY_GAP, 'kg', mem);
  assert.equal(w.weight, 20);

  mem = buildExerciseMemory(mem, {
    weighted: true,
    workingWeight: w.weight,
    targetWeight: w.weight,
    modulated: w.modulated,
    equipment: 'dumbbell',
    reps: '10'
  }, null, 'kg');
  assert.equal(mem.weightKg, 20, 'memory written before a known feel keeps the baseline');
  assert.equal(mem.lastFeel, 'solid', 'stale feel must not be inherited as a rating');

  w = resolveExerciseWeight('db_bench_press', 'steady', STEADY_GAP, 'kg', mem);
  assert.equal(w.weight, 20, 'no feel rating -> no overload');

  mem = buildExerciseMemory(mem, {
    weighted: true,
    workingWeight: w.weight,
    targetWeight: w.weight,
    modulated: w.modulated,
    equipment: 'dumbbell'
  }, 'easy', 'kg');
  w = resolveExerciseWeight('db_bench_press', 'steady', STEADY_GAP, 'kg', mem);
  assert.equal(w.weight, 22.5, 'one Easy rating adds one step');

  mem = buildExerciseMemory(mem, {
    weighted: true,
    workingWeight: w.weight,
    targetWeight: w.weight,
    modulated: w.modulated,
    equipment: 'dumbbell'
  }, 'easy', 'kg');
  w = resolveExerciseWeight('db_bench_press', 'steady', STEADY_GAP, 'kg', mem);
  assert.equal(w.weight, 25, 'the next session progresses once more, not twice');
});

test('deload targets never become the stored baseline', () => {
  const mem = { weightKg: 105, weightLb: 230, lastFeel: 'solid' };
  const deload = resolveExerciseWeight('leg_press', 'low', STEADY_GAP, 'kg', mem);
  assert.equal(deload.weight, 100);
  assert.equal(deload.modulated, true);

  const after = buildExerciseMemory(mem, {
    weighted: true,
    workingWeight: deload.weight,
    targetWeight: deload.weight,
    modulated: deload.modulated,
    equipment: 'legpress'
  }, 'solid', 'kg');
  assert.equal(after.weightKg, 105, 'deload must not re-baseline');

  const next = resolveExerciseWeight('leg_press', 'steady', STEADY_GAP, 'kg', after);
  assert.equal(next.weight, 105);
});

test('an 8-day layoff on a 25 kg dumbbell holds 25 kg as baseline', () => {
  const mem = { weightKg: 25, weightLb: 55, lastFeel: 'solid' };
  const deload = resolveExerciseWeight('db_bench_press', 'steady', { loadFactor: 0.9, suppressOverload: true, daysOff: 8 }, 'kg', mem);
  assert.equal(deload.weight, 22.5);
  assert.equal(deload.modulated, true);

  const after = buildExerciseMemory(mem, {
    weighted: true,
    workingWeight: deload.weight,
    targetWeight: deload.weight,
    modulated: deload.modulated,
    equipment: 'dumbbell'
  }, 'solid', 'kg');
  assert.equal(after.weightKg, 25);
});

test('lifting heavier than a modulated target re-baselines', () => {
  const mem = { weightKg: 25, weightLb: 55, lastFeel: 'solid' };
  const after = buildExerciseMemory(mem, {
    weighted: true,
    workingWeight: 27.5,
    targetWeight: 22.5,
    modulated: true,
    equipment: 'dumbbell'
  }, 'solid', 'kg');
  assert.equal(after.weightKg, 27.5);
});

test('deload badge percentage reflects the snapped target, not the raw factor', () => {
  const deload = resolveExerciseWeight('leg_press', 'low', STEADY_GAP, 'kg', { weightKg: 105, lastFeel: 'solid' });
  assert.equal(deload.badge, '-5% Deload');

  const layoff = resolveExerciseWeight('db_bench_press', 'steady', { loadFactor: 0.9, suppressOverload: true, daysOff: 8 }, 'kg', { weightKg: 25, lastFeel: 'solid' });
  assert.equal(layoff.badge, '-10% Deload');
});
