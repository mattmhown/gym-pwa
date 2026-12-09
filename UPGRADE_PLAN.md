# IronPulse — Beginner Safety & Clarity Upgrade

**Status:** ready to implement
**Scope:** surgical. No new screens, no new libraries, no build step.
**Verify with:** `node --test`, then a browser at 440×956 (iPhone 17 Pro Max), then a real iPhone in Home Screen mode.

---

## 1. Read this first

### What IronPulse is
A single-user, offline gym PWA for iPhone (Home Screen / standalone mode). It uses Vue 3 ES modules from `vendor/`, vanilla CSS, and no build step. It runs a fixed 14-session program (strength, intervals, walks) and adapts weights, sets and exercise choice automatically.

### Who it is for
A **beginner coming from a very sedentary lifestyle**, training alone in a public gym. They don't know gym jargon, how to set up machines, or what weight to pick. Write and design every screen for a smart adult who has never been in a gym.

### What is wrong today
The app was built as a controller for someone who already knows how to train. For this user that creates real risks:

1. **Cardio is too hard, too soon.**
   - Sessions 2, 6, 9 and 12 prescribe all-out rowing "Power Sprints" and 2-minute jog intervals at "RPE 7–8".
   - For a sedentary beginner this is the riskiest part of the program: high heart load, plus running impact on calves, Achilles and shins.
   - Sessions 6 and 12 start the sprints with **no warm-up**.
2. **First-week soreness.** Every lift is 3–4 sets from the first session. After years of inactivity this causes heavy soreness on days 2–3, the main reason beginners quit.
3. **Pressing weights are too heavy for day one.**
   - Bench press is 20 kg per hand and shoulder press 15 kg per hand.
   - They are shown as "Suggested" under the headline "Calibrated & Ready".
4. **A skill-heavy movement in Session 2.** Kettlebell swings are an explosive hip movement that three lines of text can't teach.
5. **No setup or "stop" instructions.** Nothing explains:
   - the leg press safety handles,
   - how to get dumbbells onto a bench,
   - the treadmill safety key,
   - the rower damper,
   - or when to stop.
6. **Jargon everywhere:** RPE, SPM, CNS, eccentric, supinated, Zone 2, "Overload", "Min Dose".

Interaction bugs, verified in a browser with real touch input:

- **The bottom controls change meaning instantly after a tap.**
  - A quick double-tap on "Log Set" logs the set, then the second tap lands on the rest controls.
  - On the right of the button it hits **Skip** (rest skipped).
  - In the centre it hits **Pause**: the rest timer silently stops while the phone lies on the floor.
- **After a break, the weight jumps up.** The app lightens one session, throws away the user's rating, then jumps back up:

  ```
  Back after 10 days : leg press 110 kg  "-8% Deload"            3 sets
  User rates "Max"   → rating discarded, nothing saved
  2 days later       : leg press 130 kg  "+10kg (Easy last time)" 4 sets
  ```
- **No honest way out of a session.**
  - "Machine Taken" postpones an exercise, but postponed exercises come back forever.
  - "Exit" throws away the whole session (no history, program doesn't advance) and then says "progress saved".

### The goal
Make the first weeks **safe, understandable and hard to mess up**, using the screens that already exist. Every change below either:
- lowers risk,
- replaces jargon with plain words,
- or removes a trap.

### Rules for the implementer
- **Change only what is listed here.** Leave everything else alone.
- **Never rename an exercise `id`.** History and saved weights are keyed by `id`. Names, labels and text may change.
- **No storage migration.** `schemaVersion` stays `1`.
  - New per-exercise fields (`setup`, `stopIf`, `firstTime`) only live inside a running session.
  - A session saved by the old version must still render: always use fallbacks.
- **Writing style for new text:** short, plain, no hype, no jargon.
- **When done:**
  1. Run `node --test` and make sure it passes.
  2. Bump `CACHE_VERSION` in `sw.js`.
  3. Run the checklist in section 5.

### Code map
| File | What lives there |
|---|---|
| `workouts.js` | Data: `BODY_REGIONS`, `EQUIPMENT_RULES`, `EXERCISE_LIBRARY`, `PROGRAM_SESSIONS` |
| `logic.js` | Pure training logic: `computeGapAnalysis`, `resolveExerciseWeight`, `buildExerciseMemory`, `compileSessionPlan` / `compileItem`. Unit-tested. |
| `app.js` | Vue app: state, computed values, all user actions, timer heartbeat |
| `index.html` | All templates (in-DOM Vue template) and the SVG icon sprite |
| `style.css` | All styles |
| `engine.js` | Storage, audio, wake lock, backup. **No changes needed.** |
| `sw.js` | Offline cache. Bump `CACHE_VERSION` on deploy. |
| `test/logic.test.mjs` | Tests, run with `node --test` |

Line numbers below are approximate. Go by the function or element named.

---

## 2. Must-do changes (M1–M12)

Each change is laid out as: **Why**, **Where**, **What**, **Done when**.

### M1. Starting weights

**Why.** First-session defaults are too heavy for an untrained adult, especially the presses.

**Where.** `workouts.js`: the `defaultKg` field of each exercise.

**What.** Set these values:

| `id` | now | new |
|---|---|---|
| `db_bench_press` | 20 | **12.5** |
| `db_incline_press` | 17.5 | **10** |
| `db_neutral_bench` | 17.5 | **12.5** |
| `db_shoulder_press` | 15 | **7.5** |
| `db_row` | 20 | **15** |
| `chest_supported_row` | 15 | **10** |
| `goblet_squat` | 20 | **12.5** |
| `split_squat` | 12.5 | **5** |
| `db_rdl` | 20 | **12.5** |
| `leg_press` | 105 | **65** (empty sled 45 + 10 kg per side) |
| `leg_press_high` | 95 | **65** |
| `leg_press_calf` | 85 | 85 (unchanged) |
| `lat_pulldown_wide` | 45 | **35** |
| `lat_pulldown_underhand` | 50 | **35** |
| `cable_face_pull` | 20 | **10** |
| `cable_wood_chop` | 15 | **10** |

Weights the user has already saved (`exerciseMemory`) still override these defaults. That is intended; don't change it.

**Done when.** On a fresh install, the Session 1 preview shows bench press at 12.5 kg.

### M2. Beginner cardio

**Why.** Sprints and jogging are the riskiest part of the program for a sedentary beginner. Walking intervals and steady rowing build the same base safely.

**Where.** `workouts.js`: the library entries and the session items.

**What.**

1. **`treadmill_intervals`**
   - `name`: `'Treadmill Uphill Walk Intervals'`
   - `voiceCue`: `'Treadmill walk intervals'`
   - `defaultPrescription.workLabel`: `'Fast uphill walk'`
   - `defaultPrescription.restLabel`: `'Easy flat walk'`
   - Text: see Appendix A.
2. **`rowing_intervals`**
   - `name`: `'Rowing Intervals'`
   - `defaultPrescription.workLabel`: `'Strong pace'`
   - `defaultPrescription.restLabel`: `'Easy paddle'`
   - Text: see Appendix A.
3. **Session items repeat these labels and override the library**, so change them there too:
   - Sessions **s2** and **s9**, `treadmill_intervals` items:
     - `workLabel: 'Fast uphill walk'`
     - `restLabel: 'Easy flat walk'`
   - Sessions **s2, s6, s9, s12**, `rowing_intervals` items:
     - `workLabel: 'Strong pace'`
     - `restLabel: 'Easy paddle'`
4. **Add a warm-up to s6 and s12.** Insert this as the **first** item of both:
   ```js
   { exerciseId: 'warmup_row', priority: 'warmup', durationSec: 300 },
   ```
5. **`warmup_treadmill`**: `name: 'Incline Walk Warm-Up'`. Text: see Appendix A.
6. **Session titles and subtitles:**
   - **s2:** subtitle `'Uphill Walk + Rower Intervals & Kettlebell'`
   - **s6:**
     - title `'Rowing & Core'`
     - subtitle `'Rowing Intervals & Core'`
   - **s9:** subtitle `'Uphill Walk + Rower Intervals'`
   - **s12:**
     - title `'Rowing & Kettlebell'`
     - subtitle `'Rower Intervals & Kettlebell Deadlifts'`

Keep all interval timings (rounds, work and rest seconds) unchanged.

**Done when.**
- Session 2 shows "Treadmill Uphill Walk Intervals" with "Fast uphill walk / Easy flat walk".
- Sessions 6 and 12 start with "Rowing Machine Warm-Up".

### M3. Kettlebell deadlift replaces the swing

**Why.** The deadlift teaches the same hip pattern slowly and safely. Swings can return later.

**Where.** `workouts.js`.

**What.**

1. Add this to `EXERCISE_LIBRARY`. Keep `kb_swing` in the library, unused.

   ```js
   kb_deadlift: {
     id: 'kb_deadlift',
     name: 'Kettlebell Deadlift',
     category: 'strength',
     equipment: 'kettlebell',
     mode: 'strength',
     defaultKg: 16,
     voiceCue: 'Kettlebell Deadlifts',
     setup: 'Stand with the kettlebell on the floor between your feet, in line with your ankles. Feet hip-width apart.',
     cues: [
       'Push your bum back and bend your knees a little to reach the handle. Keep your back flat.',
       'Stand up tall by pushing the floor away, and squeeze your bum at the top.',
       'Lower it the same way and let it touch the floor every rep.'
     ],
     stopIf: 'Any pain in your lower back. Burning in your bum and the backs of your legs is normal.',
     defaultPrescription: { sets: 3, reps: '10', restSec: 60, holdSec: 0 },
     swaps: { lowerBack: ['glute_bridge_band', 'leg_press_high'] }
   },
   ```

2. Replace the `kb_swing` items in the sessions:
   - **s2:** `{ exerciseId: 'kb_deadlift', priority: 'secondary', sets: 3, reps: '10', restSec: 60, canAddChargedSet: true }`
   - **s6:** `{ exerciseId: 'kb_deadlift', priority: 'primary', sets: 3, reps: '10', restSec: 60, canAddChargedSet: true }`
   - **s12:** `{ exerciseId: 'kb_deadlift', priority: 'primary', sets: 3, reps: '10', restSec: 60, canAddChargedSet: true }`

**Done when.**
- No session in `PROGRAM_SESSIONS` references `kb_swing`.
- The existing sore-joint swap tests still pass.

### M4. Setup, form and "stop if" text

**Why.** This is the teaching layer the app is missing. It is text only: it fills the empty space already on the workout screen and the existing cues panel.

**Where.** `workouts.js`, `logic.js` (`compileItem`), `app.js`, `index.html`, `style.css`.

**What.**

1. **Data.** Add an optional `setup` string and an optional `stopIf` string to each exercise, and replace the `cues` marked in **Appendix A**. The Appendix holds the exact text, including name changes. It also removes the stray `*` in the goblet squat cue.

2. **Pass the fields through.** In `logic.js`, add near the top:
   ```js
   const DEFAULT_STOP_IF = {
     strength: 'Sharp pain, or pain in a joint. Muscle burn and shaking are normal.',
     cardio: 'Chest pain or tightness, feeling dizzy or faint, or breathlessness that doesn’t settle within a minute of slowing down. Stop for today.'
   };
   ```
   Then add these to the object returned by `compileItem`:
   ```js
   setup: exercise.setup || null,
   stopIf: exercise.stopIf || (exercise.mode === 'strength' ? DEFAULT_STOP_IF.strength : DEFAULT_STOP_IF.cardio),
   ```

3. **What the bar at the bottom of the workout screen shows.** In `app.js`, add a computed and return it from `setup()`:
   ```js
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
   ```
   In `index.html`, change the `.stage-footer-cue` button text to:
   ```html
   <strong>{{ stageCue.label }}:</strong> {{ stageCue.text }}
   ```

4. **Cues panel** (`index.html`, the `activeSheet === 'cues'` sheet).
   - Before the numbered cues, add:
     ```html
     <div v-if="currentItem.setup" class="cue-row"><span class="cue-num">S</span><span><strong>Setup:</strong> {{ currentItem.setup }}</span></div>
     ```
   - After them, add:
     ```html
     <div v-if="currentItem.stopIf" class="cue-row stop-row"><span class="cue-num">!</span><span><strong>Stop if:</strong> {{ currentItem.stopIf }}</span></div>
     ```

5. **CSS.**
   ```css
   .stop-row { border-color: rgba(245, 158, 11, 0.35); }
   .stop-row .cue-num { background: rgba(245, 158, 11, 0.16); color: #fbbf24; }
   .stage-footer-cue { font-size: 0.9rem; }
   ```

**Done when.**
- Before set 1 of the bench press, the bar at the bottom of the workout screen reads "Setup: Sit on the end of a flat bench…".
- After set 1 it reads "Form: …".
- The cues panel shows Setup, the numbered cues, then Stop if.

### M5. First time on an exercise: 2 sets and a test weight

**Why.** One easier first session per exercise sharply reduces soreness in later sessions. The first set is also how the user finds the right weight.

**Where.** `logic.js` (`compileItem`, `resolveExerciseWeight`), `index.html`, `style.css`.

**What.**

1. **In `compileItem`**, before the `if (effectiveMode === 'strength')` block:
   ```js
   const memory = exerciseMemory[exercise.id];
   const firstTime = Boolean(EQUIPMENT_RULES[exercise.equipment]?.weighted) && !memory;
   ```
   - In the "Charged" branch, add `&& !firstTime` to the condition.
   - After the readiness/gap `if … else if` chain inside the strength block, add:
     ```js
     if (firstTime) {
       sets = Math.min(sets, 2);
       adaptationNote = adaptationNote || 'First time · 2 sets';
     }
     ```
   - Pass `memory` to the existing `resolveExerciseWeight(...)` call.
   - Add `firstTime` to the returned object.

2. **In `resolveExerciseWeight`**, change the initial badge:
   ```js
   let badge = memory ? `Last: ${base}${unit}` : 'First time · test weight';
   ```

3. **In `index.html`**, inside `.weight-console` after `.weight-meta-row`:
   ```html
   <p v-if="currentItem.firstTime && currentItem.completedSets.length < 2" class="first-time-hint">
     {{ currentItem.completedSets.length === 0
        ? 'Test weight. Do the reps with good form, then judge it.'
        : 'Set 1 too easy? Tap +. Couldn’t reach the reps? Tap −.' }}
   </p>
   ```

4. **CSS.**
   ```css
   .first-time-hint { font-size: 0.82rem; color: var(--text-secondary); text-align: center; }
   ```

**Done when.**
- With no saved weights, every weighted strength exercise in Session 1 shows 2 sets and the badge "First time · test weight".
- Once a weight is saved for that exercise, it gets its normal set count.

### M6. Rating after the last set: four plain options

**Why.**
- Today the options are Easy / Solid / Max. They can only hold or raise the weight, and "Max" reads as "my maximum".
- A beginner who missed reps has no way to say so.
- The "Log as Solid & Continue" button sits exactly where "Complete Final Set" was, so a double-tap rates the exercise by accident.

**Where.** `index.html`, `style.css`. The `app.js` function `submitExerciseFeel` needs no change; it already accepts any value.

**What.**

1. **Middle of the screen.** In the `awaitingFeelPrompt` template inside `.stage-center`, replace the kicker, the plate pill and the `.feel-grid` with:
   ```html
   <div class="phase-kicker">ALL {{ currentItem.sets }} SETS DONE</div>
   <div class="feel-question">
     Last set at {{ currentItem.workingWeight }} {{ state.settings.unit }}: how many more reps could you have done?
   </div>
   ```

2. **Bottom controls.** Replace the `v-if="awaitingFeelPrompt"` button ("Log as Solid & Continue") with:
   ```html
   <div v-if="awaitingFeelPrompt" class="feel-grid">
     <button type="button" class="feel-btn" @click="submitExerciseFeel('easy')">
       <span class="f-title">3 or more</span>
       <span class="f-hint">{{ currentItem.weightModulated ? 'Normal weight next time' : 'Heavier next time' }}</span>
     </button>
     <button type="button" class="feel-btn" @click="submitExerciseFeel('solid')">
       <span class="f-title">1–2 more</span><span class="f-hint">Same weight next time</span>
     </button>
     <button type="button" class="feel-btn" @click="submitExerciseFeel('max')">
       <span class="f-title">None</span><span class="f-hint">Same weight next time</span>
     </button>
     <button type="button" class="feel-btn" @click="submitExerciseFeel('fail')">
       <span class="f-title">Couldn’t finish</span><span class="f-hint">Lighter next time</span>
     </button>
   </div>
   ```
   The keys `easy`, `solid` and `max` stay the same. `fail` is new and is handled in M7.

3. **CSS.**
   ```css
   .feel-grid { grid-template-columns: repeat(2, 1fr); }
   .feel-question { font-size: 1rem; font-weight: 600; color: var(--text-primary); max-width: 320px; line-height: 1.35; }
   ```
   Remove the `.feel-btn.easy` rules.

**Done when.** After the last set, the four buttons appear at the bottom of the screen, and each one finishes the exercise.

### M7. Fix how weights are saved: lighter days and "Couldn't finish"

**Why.**
- **Lighter days.** On a "Tired" day or the first session back after a break, `buildExerciseMemory` currently saves nothing. An old "easy" rating then survives and pushes the next session's weight up, as shown in the trace in section 1.
- **"Couldn't finish"** must lower the next target.

**Where.** `logic.js`, `buildExerciseMemory`.

**What.** Replace the function body up to the unit conversion so that it reads:

```js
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
```

`resolveExerciseWeight` needs no change. It only raises the weight for `easy` (on a Normal day) or for `easy`/`solid` (on a Strong day), so `max` and `fail` never raise it.

**Tests.** Update `test/logic.test.mjs`:

- **"Low Tank deload never lowers the stored baseline"**: the `buildExerciseMemory(...)` call now returns an object, not `null`. Assert `weightKg === 20` and `lastFeel === 'solid'`.
- **"a layoff deload holds the baseline…"**: the first `buildExerciseMemory(...)` assertion now expects `weightKg === 25` and `lastFeel === 'solid'`. The second assertion (27.5) is unchanged.
- **New: back after a break, no jump.**
  1. Saved weight: leg press `{ weightKg: 120, weightLb: 265, lastFeel: 'easy' }`.
  2. Session 5, 10 days after the last session: the target is 110.
  3. Finish it at 110, rated `max`.
  4. Two days later the target is **120**, not 130.
- **New: "Couldn't finish" lowers the weight.** Bench press at 12.5 kg rated `fail` saves `weightKg === 10`.

**Done when.** All tests pass, including the two new ones.

### M8. Double-tap guard and rest controls

**Why.** The bottom controls change meaning after a tap, so a second tap lands on a different button. This was verified: one double-tap logged a set and skipped the rest timer; another logged a set and silently paused it.

**Where.** `app.js`, `index.html`, `style.css`.

**What.**

1. **In `app.js`**, after `awaitingFeelPrompt` is defined, add the following. Return `dockLocked` from `setup()`, and clear `dockLockId` in `onBeforeUnmount`.
   ```js
   // Block bottom-control taps briefly whenever those controls change meaning.
   const dockLocked = ref(false);
   let dockLockId = null;
   const dockState = computed(() => {
     const s = state.liveSession;
     if (!s) return '';
     return [s.activeIndex, currentItem.value?.completedSets?.length ?? 0, s.timer?.kind ?? 'none', awaitingFeelPrompt.value].join('|');
   });
   watch(dockState, () => {
     dockLocked.value = true;
     clearTimeout(dockLockId);
     dockLockId = setTimeout(() => { dockLocked.value = false; }, 450);
   });
   ```

2. **In `index.html`**, on the workout screen's `<footer class="thumb-dock">`, add `:class="{ locked: dockLocked }"`.

3. **CSS.**
   ```css
   .thumb-dock.locked { pointer-events: none; }
   ```

4. **Remove Pause from the rest timer.** In the `.timer-adjust-row`, delete the Pause/Resume button. Then:
   ```css
   .timer-adjust-row { grid-template-columns: 1fr 1fr 1.6fr; }
   ```
   Pause stays everywhere else (plank holds, intervals, steady cardio).

**Done when.**
- Tapping "Log Set" twice within about 400 ms logs exactly one set, and the rest timer keeps running.
- The rest controls are −15s / +15s / Skip.

### M9. Skip, "Do later", Finish now / Discard

**Why.** A taken machine or missing equipment is certain in week one. The user needs an honest way to skip or stop that keeps the work already done.

**Where.** `app.js`, `index.html`.

**What.**

1. **Rename "Machine Taken" to "Do later".**
   - In `index.html`, change the bottom-row button label from "Machine Taken" to **"Do later"**. The behaviour (`parkCurrentExercise`) stays.
   - In `parkCurrentExercise`:
     - The toast becomes `` `Moved ${item.name} to later` ``.
     - The "only exercise remaining" toast becomes `'Nothing else left. Skip it from Up next instead.'`

2. **Skip an exercise.** Add to `app.js` and return it:
   ```js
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
     audioEngine.speak(`Next, ${sess.items[nextIdx].voiceCue}`, true);
     scheduleSave(true);
   }
   ```
   Then make `'skipped'` behave like a finished item:
   - `sessionProgressPct` counts items with status `'completed'` **or** `'skipped'`.
   - `jumpToQueueItem` returns early if the target is `'skipped'`, as it already does for `'completed'`.
   - `summariseSession` needs no change: skipped items with no sets are already left out.

3. **The up-next list** (`activeSheet === 'queue'`):
   - Title becomes **"Up next"**.
   - Skipped items are disabled and greyed out like done items (`done` class), with the badge text **"Skipped"**.
   - At the end of the list, add:
     ```html
     <button v-if="currentItem" type="button" class="cta-secondary" @click="skipCurrentExercise">Skip {{ currentItem.name }}</button>
     ```

4. **Finish now / Discard.** In `app.js`, replace `abortWorkoutSession` with the following, and return the three new names:
   ```js
   const hasLoggedWork = computed(() =>
     Boolean(state.liveSession?.items.some((it) => it.status === 'completed' || it.completedSets.length > 0))
   );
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
   ```
   In the Settings sheet, replace the "Exit Active Workout Session" button with:
   ```html
   <template v-if="screen === 'session'">
     <button v-if="hasLoggedWork" type="button" class="cta-secondary" @click="finishWorkoutNow">Finish workout now · save what I did</button>
     <button type="button" class="danger-btn" @click="discardWorkout">Discard workout</button>
   </template>
   ```
   Saved weights only update for exercises that were finished. That is intended.

**Done when.**
- "Skip" removes the current exercise for good, and the session can be completed.
- "Finish workout now" shows the receipt, adds the session to history and queues the next session.
- "Discard" asks for confirmation first.

### M10. Interval screen

**Why.**
- The phone is often 1.5 m away on the rower or treadmill. The phase (work or easy) is currently only shown in small text.
- The biggest button on screen is "Skip Phase", the one the user should not press.

**Where.** `index.html` (interval template and its bottom controls), `style.css`.

**What.**

1. **Running interval template.** Replace the `.phase-kicker` content with:
   ```html
   <div class="phase-kicker">
     {{ activeSession.timer.kind === 'interval-leadin' ? 'GET READY' : 'ROUND ' + activeSession.timer.round + ' OF ' + activeSession.timer.totalRounds }}
   </div>
   <div v-if="activeSession.timer.kind !== 'interval-leadin'" class="phase-word">
     {{ activeSession.timer.kind === 'interval-work' ? activeSession.timer.workLabel : activeSession.timer.restLabel }}
   </div>
   ```

2. **CSS.**
   ```css
   .phase-word { font-size: 2.4rem; font-weight: 780; letter-spacing: -0.02em; line-height: 1.05; color: var(--accent); }
   ```

3. **Bottom controls while intervals run.** Change the "Skip Phase" button from `cta-primary` to `cta-secondary`, labelled **"Skip phase"**. Pause and Skip are now equal size.

4. The easy-phase text already switches via `stageCue` (M4).

**Done when.** During a rowing interval, "Strong pace" or "Easy paddle" shows in large text above the clock, and the two buttons are equal.

### M11. Plank countdown: 3 s → 10 s

**Why.** Three seconds isn't enough to tap, put the phone down and get into a plank.

**Where.** `app.js`, `startHoldTimer`.

**What.**
- `const leadMs = 10000;`
- Change the spoken line to `audioEngine.speak('Get into position', true);`

**Done when.** "Get into position" counts down from 10.

### M12. Wording

**Why.** Replace jargon and misleading claims with plain words. These are string changes plus one small computed.

1. **Status card on the home screen** (`logic.js`, `computeGapAnalysis`): set `headline` and `detail` as follows. Leave the other fields as they are.

   | status | headline | detail |
   |---|---|---|
   | `fresh` | First session | These are test weights. After set 1, adjust with − or +. |
   | `trained-today` | Done for today | In your first weeks, rest a day between weight sessions. Walks are fine any day. |
   | `in-rhythm` | *(card hidden, see below)* | |
   | `busy-week` | `` `${daysOff} days since your last session` `` | Same weights as last time. No increases today. |
   | `rust-shake` | Welcome back | After a break: one set fewer and about 8% lighter today. |
   | `ramp-back` | Welcome back | Long break: one set fewer and about 10% lighter today. |

2. **Home screen** (`index.html`):
   - Delete the gap-status badge from the top bar (the badge bound to `gapAnalysis.badge`). Keep the "Cycle N" badge.
   - Add `v-if="gapAnalysis.status !== 'in-rhythm'"` to `.gap-card`.
   - The reset button label "Session 1" becomes **"Restart at Session 1"**.

3. **How-do-you-feel buttons** (`index.html`). The values `low`, `steady` and `charged` are unchanged.

   | value | label | sub-label |
   |---|---|---|
   | low | Tired | Shorter, lighter |
   | steady | Normal | As planned |
   | charged | Strong | +1 set |
   | Express | Short | Fewer extras |

4. **Change notes** (`logic.js`, `compileItem`):

   | now | new |
   |---|---|
   | `'Low Tank · Smooth Zone 2'` | `'Tired · easy steady pace'` |
   | `'+1 Top Set'` | `'+1 set'` |
   | `'+1 Sprint Round'` | `'+1 round'` |
   | `` `${swappedFor} Guard Swap` `` | `` `Swapped · sore ${swappedFor.toLowerCase()}` `` |

5. **Home screen summary line** (`index.html`, `.deck-subtitle`):
   - "Express (-N accessory)" becomes "Short (−N extra)".
   - "N skipped (no safe swap)" becomes "N removed for sore joints".
   - In the preview list, the swap tag "X Safe" becomes "Swap · sore x".

6. **Reps display.** In `app.js`, add and return:
   ```js
   const repDisplay = computed(() => {
     const it = currentItem.value;
     if (!it) return null;
     if (it.holdSec > 0) return { value: `${it.holdSec}s`, unit: 'hold' };
     const [count, per] = String(it.reps).split(' / ');
     return { value: count.replace('-', '–'), unit: per ? `reps each ${per}` : 'reps' };
   });
   ```
   In the `.rep-callout`, render `repDisplay.value` and `repDisplay.unit` instead of `currentItem.reps` and the word "Target".

   | data | display |
   |---|---|
   | `10-12` | "10–12 REPS" |
   | `10 / leg` | "10 REPS EACH LEG" |
   | plank | "30s HOLD" |

7. **Sore-joint panel ("Body Guard").**

   **Home screen button:**
   - Label: "Body Clear" → **"Anything sore?"** (with guards on, it still lists them).

   **During a workout:**
   - Top-bar badge: "… Guard" → **"Sore: …"**.

   **Panel:**
   - Title: **"Sore or injured?"**
   - Status badges: "Guarded" / "Clear" → **"On" / "Off"**
   - Add one line at the top of the panel body (class `gap-detail`): *"This changes today's exercises. It isn't treatment. Sharp or worsening pain means stop and get it checked."*

   **Area descriptions** (`workouts.js`, `BODY_REGIONS[].detail`):
   - lowerBack: "Removes bending over with weight. Swaps in leg press, chest-supported rows and floor hip work."
   - shoulder: "Removes overhead and wide pressing. Swaps in palms-facing-in presses and rows."
   - knees: "Removes deep squats, lunges and running. Swaps in hip work, bike and rower."
   - wrists: "Removes planks on your hands and heavy pressing grips. Swaps in forearm and lying-down work."

8. **Other strings** (`index.html`):
   - **Install banner:** "Install to Home Screen (**Share → Add to Home Screen**) so iPhone keeps your history."
   - **Settings panel title:** "Instrument & Data Vault" → **"Settings"**
   - **Steady-cardio caption before start:** "Clock stays accurate if locked · chime needs app open" → **"You can lock your phone. The time keeps counting."**

**Done when.** No screen shows: Calibrated, CNS, Overload, Min Dose, Zone 2, RPE, SPM, Guarded, "TARGET" or "Instrument & Data Vault".

---

## 3. Should-do changes (S1–S6)

Do these after M1–M12. Each one is small.

### S1. Readable from 1.5 m and under harsh lights (`style.css`)
- `.giant-clock { font-size: clamp(5rem, 28vw, 8rem); }`. That's about 123 px on a 440 px screen; "30:00" still fits.
- `:root { --text-muted: #8b8b95; }`. Contrast goes from about 3.7:1 to about 5:1.

### S2. Remove duplicated information (`index.html`)
- **Home screen workout card:** delete the `~N min` pill. The Start button already shows the minutes.
- **Workout screen:** replace `.stage-meta-row` (the category chip plus the equipment badge) with:
  ```html
  <div v-if="currentItem.swappedFor" class="gap-detail">Swapped · sore {{ currentItem.swappedFor.toLowerCase() }}</div>
  ```
  The equipment is already shown under the weight.
- **Weight badge:** hide it when it only repeats the number:
  ```html
  v-if="currentItem.weightBadge && !currentItem.weightBadge.startsWith('Last:')"
  ```
- **Bottom row:** delete the "Cues" button. Tapping the Setup/Form bar already opens the same panel.

### S3. Honest "Short" minutes and a one-line "what changed" (`app.js`, `index.html`)
1. **Short-session minutes.** Add:
   ```js
   const expressMinutes = computed(() =>
     compileSessionPlan(PROGRAM_SESSIONS[viewedSessionIndex.value], {
       readiness: state.readiness, express: true, gap: gapAnalysis.value,
       guards: activeGuardIds.value, unit: state.settings.unit, exerciseMemory: state.exerciseMemory
     }).estMinutes
   );
   ```
   The Express button's sub-label becomes `{{ expressMinutes }} min`. Today the plan runs 15–29 minutes, not "25m".

2. **What changed.** Add:
   ```js
   const planChangeNote = computed(() => {
     const notes = [];
     if (state.readiness === 'low') notes.push('Tired: 2 sets each, lighter weights, intervals become easy steady cardio');
     if (state.readiness === 'charged') notes.push('Strong: an extra set or round where it’s safe');
     if (state.expressMode) notes.push('Short: extras dropped, shorter rests and warm-up');
     return notes.join(' · ');
   });
   ```
   Show it under `.deck-subtitle` inside the workout card:
   ```html
   <p v-if="planChangeNote" class="gap-detail">{{ planChangeNote }}</p>
   ```

### S4. Outdoor walk (`app.js`, `index.html`)
1. **Don't keep the screen awake outdoors.** In the wake-lock watcher:
   - Acquire only when there is a live session **and** `currentItem.value?.equipment !== 'outdoor'`.
   - Release otherwise.
   - Keep the existing behaviour of closing open panels when the session ends.
2. **Turnaround and finish times.** Add:
   ```js
   const walkTimes = computed(() => {
     const it = currentItem.value;
     const t = state.liveSession?.timer;
     if (!it || it.equipment !== 'outdoor' || !t || t.kind !== 'steady' || t.paused) return null;
     const fmt = (ms) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
     return { turn: fmt(t.endTime - t.totalMs / 2), done: fmt(t.endTime) };
   });
   ```
   In the steady-cardio template, when `walkTimes` is set, the caption pill reads:
   **"Turn back at {{ walkTimes.turn }} · Done at {{ walkTimes.done }}"**.
   The lock screen shows the time, so the user never needs to open the app.

### S5. Sound button order (`app.js`, `cycleAudioMode`)
Change the order to `['chimes', 'silent', 'coach']`. Going from Chimes to Silent then no longer passes through Coach, which says "Coach active" out loud.

### S6. Receipt (`index.html`)
- Hide the "Volume Moved" box when `lastReceipt.totalVolume === 0`.
- Rename "Sets & Blocks" to **"Sets done"**.

---

## 4. Out of scope (do not do)

- Exercise drawings, videos or animations.
- A typography or colour-system overhaul, surface "flattening", animation polish.
- Re-laying out the strength screen, or moving the weight +/− buttons.
- Drag-to-dismiss sheets.
- Opening the sore-joint panel during a workout. "Skip" and the "Stop if" text cover it.
- Undo for a logged set.
- Notifications, accounts, sync, nutrition, a body-metrics profile.
- Renaming exercise `id`s, changing the storage format or `schemaVersion`.
- Changes to `engine.js` (storage, audio engine, backup).

---

## 5. Acceptance checklist

### Automated (`node --test`)
- [ ] All existing tests pass, with the two updated per M7.
- [ ] New test: back after a break doesn't overshoot (leg press 110 → 120, not 130).
- [ ] New test: `fail` saves one step lighter (12.5 → 10).
- [ ] New test: with empty memory, every weighted strength item in s1 has `sets <= 2` and `weightBadge === 'First time · test weight'`.
- [ ] New test: every session's first item has `priority: 'warmup'`, or the session's `focus` is `'recovery'`.
- [ ] New test: no session in `PROGRAM_SESSIONS` uses `kb_swing`.

### Manual (browser at 440×956, then iPhone Home Screen)
1. **Fresh install, Session 1 preview:**
   - Bench press 12.5 kg, "2 × 10-12", note "First time · 2 sets".
   - Status card "First session".
2. **Start Session 1.**
   - The warm-up shows "Setup: …".
   - The bench press shows Setup before set 1 and Form after.
   - The rep display reads "10–12 REPS".
3. **Double-tap "Log Set 1" quickly:** exactly one set is logged, and the rest runs with −15s / +15s / Skip.
4. **After the last set:** four rating buttons at the bottom. Rate "Couldn't finish", and next time the target is one step lighter.
5. **Session 2:**
   - "Treadmill Uphill Walk Intervals": during work, "Fast uphill walk" shows large; during easy, the easy text shows.
   - Pause and Skip phase are equal size.
   - "Kettlebell Deadlift" appears in place of swings.
6. **Sessions 6 and 12** start with "Rowing Machine Warm-Up".
7. **Up next:**
   - "Skip …" removes the exercise for good.
   - "Do later" moves it to the end.
   - A session where everything is done or skipped finishes to the receipt.
8. **Settings during a workout:**
   - "Finish workout now" shows the receipt and adds the session to history.
   - "Discard workout" asks for confirmation.
9. **Plank:** "Get into position" counts down from 10.
10. **Back after a break.** In dev tools, set `lastCompletedAt` to 10 days ago and save leg press as `{120, easy}`:
    - The target is 110.
    - Rate it "None".
    - Set `lastCompletedAt` to 2 days later; the target is 120.
11. **Copy sweep:** none of these appear anywhere:
    - Calibrated, CNS, Overload, Min Dose, Zone 2, RPE, SPM
    - Guarded, TARGET
    - Instrument & Data Vault
12. **Deploy:** `CACHE_VERSION` in `sw.js` is bumped, and the installed app picks up the new version after relaunch.

---

## Appendix A — Exercise text (`workouts.js`)

For every exercise, add `setup`. Replace `cues` only where a **cues** line is given. Add `stopIf` only where one is given; otherwise the default from M4 applies. Apply **name** and **voiceCue** changes where listed. Leave everything else as it is. `kb_swing` is untouched.

### Warm-ups and steady cardio

**`warmup_treadmill`**
- **name:** `'Incline Walk Warm-Up'`
- **setup:** "Clip the safety key to your clothes. Stand on the side rails, start the belt at its slowest speed, step on, then speed up."
- **cues:**
  1. "Walk at about 5–5.5 km/h with the incline at 2–4%."
  2. "Stand tall, shoulders relaxed, arms swinging. Don't hold the handrails."
  3. "Aim for warm and slightly out of breath, not hard."

**`warmup_row`**
- **setup:** "Strap your feet in across the widest part of your shoe. Set the damper (the lever on the side of the fan) to 3–4. Press any button to wake the screen."
- **cues:**
  1. "Easy pace: about 20 strokes per minute (shown on the rower's screen)."
  2. "Each stroke: push with your legs, lean back slightly, then pull the handle to your lower ribs."
  3. "On the way back: arms out first, then lean forward, then bend your knees."

**`warmup_bike`**
- **setup:** "Set the seat so your knee is still slightly bent when the pedal is at the bottom."
- **cues:**
  1. "Pedal smoothly against light resistance, about 75–85 turns a minute (RPM on the screen)."
  2. "Keep your upper body relaxed and your hands light on the bars."
  3. "Aim for warm and slightly out of breath, not hard."

**`river_walk`**
- **setup:** "Start the timer, then lock your phone and put it away. The time keeps counting."
- **cues:**
  1. "Brisk pace: you can still talk in full sentences."
  2. "Relax your jaw and shoulders and let your arms swing."
  3. "Walking out and back? Turn around at the halfway time."

**`yoga_recovery`**
- **setup:** "Find a mat and some floor space. Move slowly. Nothing here should hurt."
- **cues:**
  1. "Move slowly through hip, back-twist and hamstring stretches."
  2. "Breathe out slowly (5–6 seconds) as you ease into each stretch. Never force it."
  3. "Finish with 3 minutes lying on your back, breathing slowly into your belly."

**`mobility_flow`**
- **setup:** "Find a mat and a wall. Everything is done lying down or standing."
- **cues:**
  1. "Lie on your back with your feet up on a bench or wall and breathe slowly."
  2. "Cross one ankle over the other knee and gently pull to stretch your bum. Then stretch your chest against a wall."
  3. "Move slowly between positions with long breaths out."

### Intervals

**`treadmill_intervals`**
- **name:** `'Treadmill Uphill Walk Intervals'`
- **voiceCue:** `'Treadmill walk intervals'`
- **setup:** same as `warmup_treadmill`.
- **cues:**
  1. "Work: fast uphill walk, about 6 km/h at 6–8% incline. You can say a few words, not a full sentence."
  2. "Easy: lower the incline to about 1% and slow to about 4.5 km/h until your breathing settles."
  3. "Stand tall and let your arms swing. Don't hold the handrails."

**`rowing_intervals`**
- **name:** `'Rowing Intervals'`
- **setup:** same as `warmup_row`.
- **cues:**
  1. "Work: strong, steady strokes at 22–24 strokes per minute (shown on the screen). Hard, but you could still say a few words."
  2. "Easy: slow to 18–20 strokes per minute and get your breath back."
  3. "Each stroke: legs push, lean back slightly, then pull the handle to your lower ribs."

**`bike_intervals`**
- **setup:** same as `warmup_bike`.
- **cues:**
  1. "Work: add 2–3 resistance levels and pedal fast enough that a full sentence is hard."
  2. "Easy: drop the resistance and pedal gently."
  3. "Stay seated and push smoothly through the ball of your foot."

### Legs and hips

**`leg_press`**
- **setup:** "Move the backrest so your knees can bend to 90° without your hips lifting (if you're tall, usually further back). Feet hip-width in the middle of the plate. Push the sled up, then turn the side handles out to release it. Turn them back in before you get off."
- **stopIf:** "Your lower back or bum lifts off the pad. Shorten how far you lower the sled."

**`leg_press_high`**
- **setup:** "Set up as for the leg press, with your feet higher on the plate. Release the side handles after pushing the sled up; lock them again before you get off."
- **cues:**
  1. "Feet high on the plate to work your bum and the backs of your legs."
  2. "Keep your lower back pressed into the pad. Stop lowering before your hips start to curl up."
  3. "Push through your heels at a smooth, steady speed."
- **stopIf:** same as `leg_press`.

**`leg_press_calf`**
- **setup:** "Sit in the leg press with the safety handles LOCKED. Put the balls of your feet on the bottom edge of the plate, heels hanging off."
- **cues:**
  1. "Keep your knees almost straight, but not locked."
  2. "Let your heels drop for a 1-second stretch, then push up onto your toes."
  3. "Squeeze at the top, then lower slowly."
- **stopIf:** "Your feet start slipping on the plate."

**`goblet_squat`**
- **setup:** "Hold one dumbbell upright against your chest, both hands under the top end. Feet a little wider than your hips. Put a bench behind you to squat down to."
- **cues:**
  1. "Sit down between your heels until you lightly touch the bench, then stand up."
  2. "Knees point the same way as your toes."
  3. "Keep your chest up and push the floor away through your whole foot."
- **stopIf:** "Knee pain. Burning in your thighs is normal."

**`split_squat`**
- **setup:** "Take a long step forward and lift your back heel. Keep your feet hip-width apart, like standing on train tracks. Hold a rack with one hand if you wobble."
- **cues:**
  1. "Drop your back knee straight down until it's just above the floor."
  2. "Keep most of your weight on your front foot."
  3. "Push up through your front heel. Do all reps on one leg, then switch: that's one set."
- **stopIf:** "Knee pain."

**`db_rdl`**
- **setup:** "Stand holding a dumbbell in each hand in front of your thighs, feet hip-width apart."
- **cues:**
  1. "Soften your knees and push your bum back toward the wall behind you."
  2. "Let the dumbbells slide down your thighs. Stop when you feel a stretch in the backs of your legs (usually around knee height). Keep your back flat."
  3. "Stand back up by pushing your hips forward and squeezing your bum. Don't lean back at the top."
- **stopIf:** "Any pain in your lower back."

**`glute_bridge_band`**
- **setup:** "Lie on your back on a mat with a band looped just above your knees. Feet flat, heels about a hand's length from your bum."
- **cues:**
  1. "Push your knees out against the band."
  2. "Squeeze your bum to lift your hips until you're in a straight line from knees to shoulders."
  3. "Hold 2 seconds at the top, then lower slowly."

**`band_side_steps`**
- **setup:** "Loop a band just above your knees (around your ankles is harder). Bend your knees slightly, like a quarter squat."
- **cues:**
  1. "Step sideways with control. Don't let your feet snap together."
  2. "Toes point forward. Don't rock side to side."
  3. "Step all the way one direction, then come back: that's one set."

**`kb_deadlift`**: new; full entry in M3.

### Pushing

**`db_bench_press`**
- **setup:** "Sit on the end of a flat bench with the dumbbells standing on your thighs. Lie back and use your knees to help lift them up above your chest. To finish, bring them down to your chest and sit up holding them. Don't drop them out to the sides."
- **cues:**
  1. "Squeeze your shoulder blades together and down into the bench. Feet flat on the floor."
  2. "Lower the dumbbells to the sides of your chest, elbows angled slightly in, not straight out."
  3. "Press up until your arms are straight."
- **stopIf:** "Pain at the front of your shoulder."

**`db_incline_press`**
- **setup:** "Set the bench 1–2 notches up from flat. Get the dumbbells into position the same way as the flat bench press."
- **cues:**
  1. "Lower the dumbbells slowly (about 2 seconds) to your upper chest."
  2. "Keep your wrists straight, stacked over your elbows."
  3. "Press up until your arms are straight."
- **stopIf:** "Pain at the front of your shoulder."

**`db_neutral_bench`**
- **setup:** "Flat bench. Get the dumbbells up the same way as the bench press, with your palms facing each other."
- **cues:**
  1. "Palms face each other the whole time, elbows close to your sides."
  2. "Pause just above your chest. Don't bounce."
  3. "Press up until your arms are straight."
- **stopIf:** "Pain at the front of your shoulder."

**`db_shoulder_press`**
- **setup:** "Set the backrest one notch below fully upright. Sit with the dumbbells on your thighs, then lift them to shoulder height one at a time."
- **cues:**
  1. "Press the dumbbells up and slightly in until your arms are straight."
  2. "Keep your elbows slightly in front of your body, not straight out to the sides."
  3. "Lower to about ear height. Keep your lower back against the pad; don't arch."
- **stopIf:** "A pinch or pain in your shoulder."

### Pulling

**`db_row`**
- **setup:** "Put one knee and the same-side hand on a flat bench, back flat like a table. Dumbbell in your other hand, arm hanging straight."
- **cues:**
  1. "Pull the dumbbell up toward your hip pocket."
  2. "Don't shrug toward your ear."
  3. "Lower it all the way to feel a stretch. Do all reps on one side, then switch: that's one set."
- **stopIf:** "Lower-back pain."

**`chest_supported_row`**
- **setup:** "Set a bench to a 30–45° incline and lie chest-down on it, a dumbbell in each hand hanging straight down."
- **cues:**
  1. "Pull your elbows back and squeeze your shoulder blades together for 1 second."
  2. "Lower slowly until your arms are straight."
  3. "Keep your chin tucked and look at the floor."

**`lat_pulldown_wide`**
- **setup:** "Set the thigh pad so your legs are locked in snugly (tall people: usually the highest setting). Stand to grab the bar just wider than your shoulders, then sit down with it."
- **cues:**
  1. "Pull your shoulders down first, then pull your elbows down toward your hips."
  2. "Bring the bar to your upper chest. Never behind your head."
  3. "Let it rise slowly until your arms are straight."
- **stopIf:** "A pinch in your shoulder."

**`lat_pulldown_underhand`**
- **setup:** "Same seat and thigh pad as the wide pull-down. Grab the bar with your palms facing you, hands shoulder-width apart."
- **cues:**
  1. "Chest up. Pull your elbows down past your ribs to bring the bar to your lower chest."
  2. "Let it rise slowly (about 2 seconds) until your arms are straight."
  3. "Don't swing your body to move the weight."
- **stopIf:** "A pinch in your shoulder or elbow."

**`cable_face_pull`**
- **setup:** "Attach the rope. Move the pulley to eye height: pull the pin out, slide it, push the pin back in. Hold the rope ends with your thumbs pointing back toward you."
- **cues:**
  1. "Pull the rope toward your forehead, pulling the ends apart."
  2. "Finish with your hands beside your ears."
  3. "Pause 1 second, then let it back slowly."
- **stopIf:** "Shoulder pain."

### Core

**`cable_wood_chop`**
- **setup:** "Move the pulley to chest height (pull the pin, slide it, push it back in) and attach a single handle. Stand side-on to the machine, feet wide."
- **cues:**
  1. "Hold the handle with both hands, arms almost straight."
  2. "Turn your chest and shoulders together away from the machine, letting your back foot pivot."
  3. "Return slowly. Do all reps on one side, then switch: that's one set."
- **stopIf:** "Lower-back pain."

**`plank_pushup`**
- **name:** `'High Plank Hold'`
- **voiceCue:** `'High plank hold'`
- **setup:** "Hands under your shoulders on a mat, legs straight behind you, feet a little wider than your hips. Knees down is fine."
- **cues:**
  1. "Squeeze your bum and keep your body in a straight line."
  2. "Push the floor away so your upper back doesn't sag."
  3. "Breathe steadily. Don't hold your breath."
- **stopIf:** "Your lower back sags or aches, or your wrists hurt."

**`plank_shoulder_tap`**
- **name:** `'Plank Shoulder Taps'`
- **setup:** "High plank: hands under your shoulders, feet wider than your hips. Knees down is fine."
- **cues:**
  1. "Lift one hand and slowly tap the opposite shoulder."
  2. "Keep your hips still. Don't rock side to side."
  3. "Alternate sides until the timer ends."
- **stopIf:** "Your lower back sags or aches, or your wrists hurt."

**`forearm_plank`**
- **name:** `'Forearm Plank'`
- **setup:** "Forearms on a mat, elbows under your shoulders, legs straight behind you. Knees down is fine."
- **cues:**
  1. "Squeeze your thighs and bum; keep your body in a straight line."
  2. "Gently pull your elbows toward your toes without moving them."
  3. "Look at the floor just ahead of your hands."
- **stopIf:** "Your lower back sags or aches."

**`dip_leg_raise`**
- **name:** `'Dip-Station Leg Raises'`
- **setup:** "Step up into the dip station (the tall frame with two padded arm rests). Forearms on the pads, hands on the grips, legs hanging."
- **cues:**
  1. "Press down through your forearms so your shoulders stay away from your ears."
  2. "Lift your knees toward your chest, then curl your hips up slightly."
  3. "Lower slowly (about 2 seconds). Bent knees are fine."
- **stopIf:** "Lower-back or shoulder pain."

**`dead_bug`**
- **name:** `'Dead Bugs'`
- **setup:** "Lie on your back on a mat. Arms pointing at the ceiling, knees bent at 90° above your hips."
- **cues:**
  1. "Press your lower back flat into the mat."
  2. "Slowly straighten one leg and lower the opposite arm toward the floor while breathing out."
  3. "Come back and switch sides. Keep your lower back flat the whole time."
