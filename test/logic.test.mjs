// Run with: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { PROGRAM_SESSIONS, EXERCISE_LIBRARY, BODY_REGIONS } from '../workouts.js';
import {
  compileSessionPlan,
  computeGapAnalysis,
  flaggedRegions,
  resolveExerciseWeight,
  buildExerciseMemory,
  summariseSession
} from '../logic.js';

const GUARD_IDS = BODY_REGIONS.map((r) => r.id);
const NO_GAP = computeGapAnalysis(null, Date.now(), 0);
const DAY = 86400000;

function allGuardCombos() {
  const combos = [];
  for (let mask = 0; mask < 1 << GUARD_IDS.length; mask++) {
    combos.push(GUARD_IDS.filter((_, i) => mask & (1 << i)));
  }
  return combos;
}

function plan(session, overrides = {}) {
  return compileSessionPlan(session, {
    readiness: 'steady',
    express: false,
    gap: NO_GAP,
    guards: [],
    unit: 'kg',
    exerciseMemory: {},
    ...overrides
  });
}

// Simulates finishing a strength item at its target weight (or `lifted`).
function finishedItem(compiled, lifted = compiled.targetWeight) {
  return { ...compiled, unit: 'kg', workingWeight: lifted };
}

test('every exercise referenced by sessions and swap lists exists', () => {
  for (const s of PROGRAM_SESSIONS) {
    for (const item of s.items) assert.ok(EXERCISE_LIBRARY[item.exerciseId], `${s.id}: ${item.exerciseId}`);
  }
  for (const ex of Object.values(EXERCISE_LIBRARY)) {
    for (const ids of Object.values(ex.swaps || {})) {
      for (const id of [].concat(ids)) assert.ok(EXERCISE_LIBRARY[id], `${ex.id} -> ${id}`);
    }
  }
});

test('Body Guard never serves a flagged lift or a duplicate (all guard combos x all sessions)', () => {
  for (const guards of allGuardCombos()) {
    for (const s of PROGRAM_SESSIONS) {
      for (const express of [false, true]) {
        const p = plan(s, { guards, express });
        const ids = p.items.map((it) => it.exerciseId);
        for (const id of ids) {
          assert.deepEqual(flaggedRegions(EXERCISE_LIBRARY[id], guards), [], `${guards.join('+') || 'none'} ${s.id}: served ${id}`);
        }
        assert.equal(new Set(ids).size, ids.length, `${guards.join('+') || 'none'} ${s.id}: duplicate in ${ids.join(',')}`);
        assert.ok(p.items.length > 0, `${guards.join('+')} ${s.id}: empty session`);
        assert.equal(p.items.length + p.droppedSwaps + p.trimmedAccessories, s.items.length);
      }
    }
  }
});

test('Wrists guard swaps bench press to a wrist-safe lift (regression)', () => {
  const s1 = PROGRAM_SESSIONS.find((s) => s.id === 's1');
  const bench = plan(s1, { guards: ['wrists'] }).items.find((it) => it.originalExerciseId === 'db_bench_press');
  if (bench) {
    assert.notEqual(bench.exerciseId, 'lat_pulldown_wide');
    assert.deepEqual(flaggedRegions(EXERCISE_LIBRARY[bench.exerciseId], ['wrists']), []);
  }
});

test('Low Tank deload never lowers the stored baseline', () => {
  const memory = { weightKg: 20, weightLb: 45, lastFeel: 'solid' };
  const w = resolveExerciseWeight('db_bench_press', 'low', NO_GAP, 'kg', memory);
  assert.equal(w.weight, 17.5);
  assert.equal(w.modulated, true);
  assert.equal(w.badge, '-13% Deload'); // real snapped drop, not the raw 8% factor

  const item = { exerciseId: 'db_bench_press', equipment: 'dumbbell', weighted: true, targetWeight: w.weight, baseWeight: w.base, weightModulated: w.modulated };
  assert.equal(buildExerciseMemory(memory, finishedItem(item), 'easy'), null);
});

test('a layoff deload holds the baseline, and lifting above baseline re-baselines', () => {
  const gap = computeGapAnalysis(Date.now() - 8 * DAY, Date.now(), 3);
  const memory = { weightKg: 25, weightLb: 55, lastFeel: 'solid' };
  const w = resolveExerciseWeight('db_bench_press', 'steady', gap, 'kg', memory);
  assert.ok(w.weight < 25 && w.modulated);
  const item = { exerciseId: 'db_bench_press', equipment: 'dumbbell', weighted: true, targetWeight: w.weight, baseWeight: w.base, weightModulated: true };
  assert.equal(buildExerciseMemory(memory, finishedItem(item), 'solid'), null);
  assert.equal(buildExerciseMemory(memory, finishedItem(item, 27.5), 'solid').weightKg, 27.5);
});

test('a deload rounded away by coarse steps is not labelled a deload', () => {
  const w = resolveExerciseWeight('kb_swing', 'low', NO_GAP, 'kg', { weightKg: 16, weightLb: 35, lastFeel: 'solid' });
  assert.equal(w.weight, 16);
  assert.equal(w.modulated, false);
  assert.ok(!w.badge.includes('Deload'));
});

test('normal day: Easy progresses once next time, Solid holds', () => {
  const memory = { weightKg: 20, weightLb: 45, lastFeel: 'easy' };
  const w = resolveExerciseWeight('db_bench_press', 'steady', NO_GAP, 'kg', memory);
  assert.equal(w.weight, 22.5);
  const item = { exerciseId: 'db_bench_press', equipment: 'dumbbell', weighted: true, targetWeight: w.weight, baseWeight: w.base, weightModulated: false };
  const next = buildExerciseMemory(memory, finishedItem(item), 'solid');
  assert.equal(next.weightKg, 22.5);
  assert.equal(resolveExerciseWeight('db_bench_press', 'steady', NO_GAP, 'kg', next).weight, 22.5);
});

test('session summary keeps per-exercise detail', () => {
  const sess = {
    startedAt: 0,
    items: [
      { exerciseId: 'db_bench_press', name: 'Bench', equipment: 'dumbbell', unit: 'kg', reps: '10-12', feel: 'solid', status: 'completed', completedSets: [{ weight: 20, reps: '10-12' }, { weight: 22.5, reps: '10-12' }] },
      { exerciseId: 'warmup_row', name: 'Row', equipment: 'rower', status: 'completed', completedSets: [], actualDurationSec: 300 }
    ]
  };
  const s = summariseSession(sess, 30 * 60000);
  assert.equal(s.durationMin, 30);
  assert.equal(s.totalSets, 3);
  assert.deepEqual(s.exercises[0], { id: 'db_bench_press', name: 'Bench', sets: 2, reps: '10-12', weight: 22.5, unit: 'kg', feel: 'solid' });
  assert.deepEqual(s.exercises[1], { id: 'warmup_row', name: 'Row', minutes: 5 });
});
