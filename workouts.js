export const BODY_REGIONS = [
  {
    id: 'lowerBack',
    label: 'Lower Back',
    shortLabel: 'Back',
    detail: 'Removes bending over with weight. Swaps in leg press, chest-supported rows and floor hip work.'
  },
  {
    id: 'shoulder',
    label: 'Shoulder',
    shortLabel: 'Shoulder',
    detail: 'Removes overhead and wide pressing. Swaps in palms-facing-in presses and rows.'
  },
  {
    id: 'knees',
    label: 'Knees',
    shortLabel: 'Knees',
    detail: 'Removes deep squats, lunges and running. Swaps in hip work, bike and rower.'
  },
  {
    id: 'wrists',
    label: 'Wrists',
    shortLabel: 'Wrists',
    detail: 'Removes planks on your hands and heavy pressing grips. Swaps in forearm and lying-down work.'
  }
];

export const EQUIPMENT_RULES = {
  legpress: {
    label: 'Total Sled',
    stepKg: 10,
    stepLb: 20,
    weighted: true
  },
  cable: {
    label: 'Pin Stack',
    stepKg: 5,
    stepLb: 10,
    weighted: true
  },
  kettlebell: {
    label: 'Kettlebell',
    stepKg: 4,
    stepLb: 10,
    weighted: true
  },
  dumbbell: {
    label: 'Per Dumbbell',
    stepKg: 2.5,
    stepLb: 5,
    weighted: true
  },
  band: {
    label: 'Resistance Band',
    stepKg: 0,
    stepLb: 0,
    weighted: false
  },
  dipstation: {
    label: 'Forearm Pads',
    stepKg: 0,
    stepLb: 0,
    weighted: false
  },
  bodyweight: {
    label: 'Bodyweight',
    stepKg: 0,
    stepLb: 0,
    weighted: false
  },
  rower: {
    label: 'Rowing Erg',
    stepKg: 0,
    stepLb: 0,
    weighted: false
  },
  treadmill: {
    label: 'Treadmill',
    stepKg: 0,
    stepLb: 0,
    weighted: false
  },
  bike: {
    label: 'Stationary Bike',
    stepKg: 0,
    stepLb: 0,
    weighted: false
  },
  outdoor: {
    label: 'Outdoor Pace',
    stepKg: 0,
    stepLb: 0,
    weighted: false
  }
};

export const LEG_PRESS_PLATES = {
  kg: [20, 15, 10, 5, 2.5],
  lb: [45, 35, 25, 10, 5, 2.5]
};

// Shared machine setup lines (same machine, same setup).
const TREADMILL_SETUP =
  'Clip the safety key to your clothes. Stand on the side rails, start the belt at its slowest speed, step on, then speed up.';
const ROWER_SETUP =
  'Strap your feet in across the widest part of your shoe. Set the damper (the lever on the side of the fan) to 3–4. Press any button to wake the screen.';
const BIKE_SETUP = 'Set the seat so your knee is still slightly bent when the pedal is at the bottom.';
const LEG_PRESS_STOP_IF = 'Your lower back or bum lifts off the pad. Shorten how far you lower the sled.';
const FRONT_SHOULDER_STOP_IF = 'Pain at the front of your shoulder.';

export const EXERCISE_LIBRARY = {
  // --- WARM-UPS & STEADY RECOVERY ---
  warmup_treadmill: {
    id: 'warmup_treadmill',
    name: 'Incline Walk Warm-Up',
    category: 'cardio',
    equipment: 'treadmill',
    mode: 'steady',
    defaultKg: 0,
    voiceCue: 'Treadmill warm up',
    setup: TREADMILL_SETUP,
    cues: [
      'Walk at about 5–5.5 km/h with the incline at 2–4%.',
      'Stand tall, shoulders relaxed, arms swinging. Don’t hold the handrails.',
      'Aim for warm and slightly out of breath, not hard.'
    ],
    defaultPrescription: { durationSec: 480 },
    swaps: {
      knees: ['warmup_bike', 'warmup_row']
    }
  },

  warmup_row: {
    id: 'warmup_row',
    name: 'Rowing Machine Warm-Up',
    category: 'cardio',
    equipment: 'rower',
    mode: 'steady',
    defaultKg: 0,
    voiceCue: 'Rowing warm up',
    setup: ROWER_SETUP,
    cues: [
      'Easy pace: about 20 strokes per minute (shown on the rower’s screen).',
      'Each stroke: push with your legs, lean back slightly, then pull the handle to your lower ribs.',
      'On the way back: arms out first, then lean forward, then bend your knees.'
    ],
    defaultPrescription: { durationSec: 360 },
    swaps: {
      lowerBack: ['warmup_bike', 'warmup_treadmill'],
      knees: ['warmup_bike']
    }
  },

  warmup_bike: {
    id: 'warmup_bike',
    name: 'Stationary Bike Spin',
    category: 'cardio',
    equipment: 'bike',
    mode: 'steady',
    defaultKg: 0,
    voiceCue: 'Stationary bike warm up',
    setup: BIKE_SETUP,
    cues: [
      'Pedal smoothly against light resistance, about 75–85 turns a minute (RPM on the screen).',
      'Keep your upper body relaxed and your hands light on the bars.',
      'Aim for warm and slightly out of breath, not hard.'
    ],
    defaultPrescription: { durationSec: 360 }
  },

  river_walk: {
    id: 'river_walk',
    name: 'Outdoor River Walk',
    category: 'recovery',
    equipment: 'outdoor',
    mode: 'steady',
    defaultKg: 0,
    voiceCue: 'Outdoor recovery walk',
    setup: 'Start the timer, then lock your phone and put it away. The time keeps counting.',
    cues: [
      'Brisk pace: you can still talk in full sentences.',
      'Relax your jaw and shoulders and let your arms swing.',
      'Walking out and back? Turn around at the halfway time.'
    ],
    defaultPrescription: { durationSec: 1800 },
    swaps: {
      knees: ['warmup_bike', 'mobility_flow']
    }
  },

  yoga_recovery: {
    id: 'yoga_recovery',
    name: 'Yoga & Mobility Flow',
    category: 'recovery',
    equipment: 'bodyweight',
    mode: 'steady',
    defaultKg: 0,
    voiceCue: 'Mobility and yoga flow',
    setup: 'Find a mat and some floor space. Move slowly. Nothing here should hurt.',
    cues: [
      'Move slowly through hip, back-twist and hamstring stretches.',
      'Breathe out slowly (5–6 seconds) as you ease into each stretch. Never force it.',
      'Finish with 3 minutes lying on your back, breathing slowly into your belly.'
    ],
    defaultPrescription: { durationSec: 1500 },
    swaps: {
      wrists: ['mobility_flow'],
      lowerBack: ['mobility_flow', 'river_walk']
    }
  },

  mobility_flow: {
    id: 'mobility_flow',
    name: 'Joint-Safe Decompression Flow',
    category: 'recovery',
    equipment: 'bodyweight',
    mode: 'steady',
    defaultKg: 0,
    voiceCue: 'Decompression mobility',
    setup: 'Find a mat and a wall. Everything is done lying down or standing.',
    cues: [
      'Lie on your back with your feet up on a bench or wall and breathe slowly.',
      'Cross one ankle over the other knee and gently pull to stretch your bum. Then stretch your chest against a wall.',
      'Move slowly between positions with long breaths out.'
    ],
    defaultPrescription: { durationSec: 1200 }
  },

  // --- STRUCTURED INTERVALS ---
  treadmill_intervals: {
    id: 'treadmill_intervals',
    name: 'Treadmill Uphill Walk Intervals',
    category: 'cardio',
    equipment: 'treadmill',
    mode: 'intervals',
    defaultKg: 0,
    voiceCue: 'Treadmill walk intervals',
    setup: TREADMILL_SETUP,
    cues: [
      'Work: fast uphill walk, about 6 km/h at 6–8% incline. You can say a few words, not a full sentence.',
      'Easy: lower the incline to about 1% and slow to about 4.5 km/h until your breathing settles.',
      'Stand tall and let your arms swing. Don’t hold the handrails.'
    ],
    defaultPrescription: {
      rounds: 4,
      workSec: 120,
      restSec: 60,
      workLabel: 'Fast uphill walk',
      restLabel: 'Easy flat walk'
    },
    swaps: {
      knees: ['rowing_intervals', 'bike_intervals'],
      lowerBack: ['bike_intervals']
    }
  },

  rowing_intervals: {
    id: 'rowing_intervals',
    name: 'Rowing Intervals',
    category: 'cardio',
    equipment: 'rower',
    mode: 'intervals',
    defaultKg: 0,
    voiceCue: 'Rowing intervals',
    setup: ROWER_SETUP,
    cues: [
      'Work: strong, steady strokes at 22–24 strokes per minute (shown on the screen). Hard, but you could still say a few words.',
      'Easy: slow to 18–20 strokes per minute and get your breath back.',
      'Each stroke: legs push, lean back slightly, then pull the handle to your lower ribs.'
    ],
    defaultPrescription: {
      rounds: 4,
      workSec: 60,
      restSec: 120,
      workLabel: 'Strong pace',
      restLabel: 'Easy paddle'
    },
    swaps: {
      lowerBack: ['bike_intervals'],
      wrists: ['bike_intervals', 'treadmill_intervals']
    }
  },

  bike_intervals: {
    id: 'bike_intervals',
    name: 'Bike Resistance Intervals',
    category: 'cardio',
    equipment: 'bike',
    mode: 'intervals',
    defaultKg: 0,
    voiceCue: 'Bike intervals',
    setup: BIKE_SETUP,
    cues: [
      'Work: add 2–3 resistance levels and pedal fast enough that a full sentence is hard.',
      'Easy: drop the resistance and pedal gently.',
      'Stay seated and push smoothly through the ball of your foot.'
    ],
    defaultPrescription: {
      rounds: 5,
      workSec: 60,
      restSec: 90,
      workLabel: 'Fast Spin',
      restLabel: 'Easy Pedal'
    }
  },

  // --- LOWER BODY STRENGTH & POWER ---
  leg_press: {
    id: 'leg_press',
    name: '45° Sled Leg Press',
    category: 'strength',
    equipment: 'legpress',
    mode: 'strength',
    defaultKg: 65,
    voiceCue: 'Leg Press',
    setup:
      'Move the backrest so your knees can bend to 90° without your hips lifting (if you’re tall, usually further back). Feet shoulder-width in the middle of the plate. Push the sled up, then turn the side handles out to release it. Turn them back in before you get off.',
    cues: [
      'Place feet shoulder-width mid-sled; lock hips and lower back firmly into pad.',
      'Lower controlled to ~90° knee bend without tailbone curling off seat.',
      'Drive through whole foot and stop just shy of hard knee lockout.'
    ],
    stopIf: LEG_PRESS_STOP_IF,
    defaultPrescription: { sets: 3, reps: '10-12', restSec: 75, holdSec: 0 },
    swaps: {
      knees: ['glute_bridge_band', 'db_rdl'],
      lowerBack: ['leg_press_high', 'glute_bridge_band']
    }
  },

  leg_press_high: {
    id: 'leg_press_high',
    name: 'High-Foot Glute Leg Press',
    category: 'strength',
    equipment: 'legpress',
    mode: 'strength',
    defaultKg: 65,
    voiceCue: 'High-Foot Leg Press',
    setup:
      'Set up as for the leg press, with your feet higher on the plate. Release the side handles after pushing the sled up; lock them again before you get off.',
    cues: [
      'Feet high on the plate to work your bum and the backs of your legs.',
      'Keep your lower back pressed into the pad. Stop lowering before your hips start to curl up.',
      'Push through your heels at a smooth, steady speed.'
    ],
    stopIf: LEG_PRESS_STOP_IF,
    defaultPrescription: { sets: 3, reps: '10-12', restSec: 75, holdSec: 0 },
    swaps: {
      knees: ['glute_bridge_band']
    }
  },

  leg_press_calf: {
    id: 'leg_press_calf',
    name: 'Leg Press Calf Raises',
    category: 'strength',
    equipment: 'legpress',
    mode: 'strength',
    defaultKg: 85,
    voiceCue: 'Sled Calf Raises',
    setup:
      'Sit in the leg press with the safety handles LOCKED. Put the balls of your feet on the bottom edge of the plate, heels hanging off.',
    cues: [
      'Keep your knees almost straight, but not locked.',
      'Let your heels drop for a 1-second stretch, then push up onto your toes.',
      'Squeeze at the top, then lower slowly.'
    ],
    stopIf: 'Your feet start slipping on the plate.',
    defaultPrescription: { sets: 2, reps: '15', restSec: 45, holdSec: 0 }
  },

  goblet_squat: {
    id: 'goblet_squat',
    name: 'Dumbbell Goblet Squat',
    category: 'strength',
    equipment: 'dumbbell',
    mode: 'strength',
    defaultKg: 12.5,
    voiceCue: 'Goblet Squats',
    setup:
      'Hold one dumbbell upright against your chest, both hands under the top end. Feet a little wider than your hips. Put a bench behind you to squat down to.',
    cues: [
      'Sit down between your heels until you lightly touch the bench, then stand up.',
      'Knees point the same way as your toes.',
      'Keep your chest up and push the floor away through your whole foot.'
    ],
    stopIf: 'Knee pain. Burning in your thighs is normal.',
    defaultPrescription: { sets: 3, reps: '10-12', restSec: 60, holdSec: 0 },
    swaps: {
      knees: ['db_rdl', 'glute_bridge_band'],
      lowerBack: ['leg_press', 'glute_bridge_band'],
      wrists: ['leg_press', 'glute_bridge_band']
    }
  },

  split_squat: {
    id: 'split_squat',
    name: 'Dumbbell Split Squats',
    category: 'strength',
    equipment: 'dumbbell',
    mode: 'strength',
    defaultKg: 5,
    voiceCue: 'Split Squats',
    setup:
      'Take a long step forward and lift your back heel. Keep your feet hip-width apart, like standing on train tracks. Hold a rack with one hand if you wobble.',
    cues: [
      'Drop your back knee straight down until it’s just above the floor.',
      'Keep most of your weight on your front foot.',
      'Push up through your front heel. Do all reps on one leg, then switch: that’s one set.'
    ],
    stopIf: 'Knee pain.',
    defaultPrescription: { sets: 3, reps: '10 / leg', restSec: 65, holdSec: 0 },
    swaps: {
      knees: ['glute_bridge_band', 'band_side_steps'],
      lowerBack: ['leg_press_high', 'glute_bridge_band'],
      wrists: ['leg_press', 'glute_bridge_band']
    }
  },

  db_rdl: {
    id: 'db_rdl',
    name: 'Dumbbell Romanian Deadlift',
    category: 'strength',
    equipment: 'dumbbell',
    mode: 'strength',
    defaultKg: 12.5,
    voiceCue: 'Romanian Deadlifts',
    setup: 'Stand holding a dumbbell in each hand in front of your thighs, feet hip-width apart.',
    cues: [
      'Soften your knees and push your bum back toward the wall behind you.',
      'Let the dumbbells slide down your thighs. Stop when you feel a stretch in the backs of your legs (usually around knee height). Keep your back flat.',
      'Stand back up by pushing your hips forward and squeezing your bum. Don’t lean back at the top.'
    ],
    stopIf: 'Any pain in your lower back.',
    defaultPrescription: { sets: 3, reps: '10-12', restSec: 65, holdSec: 0 },
    swaps: {
      lowerBack: ['leg_press_high', 'glute_bridge_band'],
      wrists: ['leg_press_high', 'glute_bridge_band']
    }
  },

  glute_bridge_band: {
    id: 'glute_bridge_band',
    name: 'Banded Glute Bridges',
    category: 'strength',
    equipment: 'band',
    mode: 'strength',
    defaultKg: 0,
    voiceCue: 'Banded Glute Bridges',
    setup:
      'Lie on your back on a mat with a band looped just above your knees. Feet flat, heels about a hand’s length from your bum.',
    cues: [
      'Push your knees out against the band.',
      'Squeeze your bum to lift your hips until you’re in a straight line from knees to shoulders.',
      'Hold 2 seconds at the top, then lower slowly.'
    ],
    defaultPrescription: { sets: 3, reps: '15', restSec: 50, holdSec: 0 }
  },

  band_side_steps: {
    id: 'band_side_steps',
    name: 'Banded Lateral Walks',
    category: 'strength',
    equipment: 'band',
    mode: 'strength',
    defaultKg: 0,
    voiceCue: 'Banded Side Steps',
    setup:
      'Loop a band just above your knees (around your ankles is harder). Bend your knees slightly, like a quarter squat.',
    cues: [
      'Step sideways with control. Don’t let your feet snap together.',
      'Toes point forward. Don’t rock side to side.',
      'Step all the way one direction, then come back: that’s one set.'
    ],
    defaultPrescription: { sets: 3, reps: '15 / side', restSec: 45, holdSec: 0 }
  },

  // Kept for later cycles; not used in the program while the hinge is being learned.
  kb_swing: {
    id: 'kb_swing',
    name: 'Russian Kettlebell Swings',
    category: 'power',
    equipment: 'kettlebell',
    mode: 'strength',
    defaultKg: 16,
    voiceCue: 'Kettlebell Swings',
    cues: [
      'Snap hips explosively—arms are relaxed ropes, never lifting with shoulders.',
      'Float bell to chest height, hitting a crisp standing plank at the top.',
      'Wait until forearms touch upper thighs before hinging into the next rep.'
    ],
    defaultPrescription: { sets: 3, reps: '15', restSec: 60, holdSec: 0 },
    swaps: {
      lowerBack: ['glute_bridge_band', 'leg_press_high'],
      shoulder: ['leg_press_high', 'glute_bridge_band'],
      wrists: ['glute_bridge_band']
    }
  },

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
    swaps: {
      lowerBack: ['glute_bridge_band', 'leg_press_high']
    }
  },

  // --- UPPER BODY PUSH & PULL ---
  db_bench_press: {
    id: 'db_bench_press',
    name: 'Flat Dumbbell Bench Press',
    category: 'strength',
    equipment: 'dumbbell',
    mode: 'strength',
    defaultKg: 12.5,
    voiceCue: 'Dumbbell Bench Press',
    setup:
      'Sit on the end of a flat bench with the dumbbells standing on your thighs. Lie back and use your knees to help lift them up above your chest. To finish, bring them down to your chest and sit up holding them. Don’t drop them out to the sides.',
    cues: [
      'Squeeze your shoulder blades together and down into the bench. Feet flat on the floor.',
      'Lower the dumbbells to the sides of your chest, elbows angled slightly in, not straight out.',
      'Press up until your arms are straight.'
    ],
    stopIf: FRONT_SHOULDER_STOP_IF,
    defaultPrescription: { sets: 3, reps: '10-12', restSec: 65, holdSec: 0 },
    swaps: {
      shoulder: ['db_neutral_bench', 'chest_supported_row'],
      wrists: ['lat_pulldown_wide', 'chest_supported_row']
    }
  },

  db_incline_press: {
    id: 'db_incline_press',
    name: 'Incline Dumbbell Press',
    category: 'strength',
    equipment: 'dumbbell',
    mode: 'strength',
    defaultKg: 10,
    voiceCue: 'Incline Dumbbell Press',
    setup:
      'Set the bench 1–2 notches up from flat. Get the dumbbells into position the same way as the flat bench press.',
    cues: [
      'Lower the dumbbells slowly (about 2 seconds) to your upper chest.',
      'Keep your wrists straight, stacked over your elbows.',
      'Press up until your arms are straight.'
    ],
    stopIf: FRONT_SHOULDER_STOP_IF,
    defaultPrescription: { sets: 3, reps: '10-12', restSec: 65, holdSec: 0 },
    swaps: {
      shoulder: ['db_neutral_bench', 'chest_supported_row'],
      wrists: ['chest_supported_row', 'lat_pulldown_wide']
    }
  },

  db_neutral_bench: {
    id: 'db_neutral_bench',
    name: 'Neutral-Grip Dumbbell Press',
    category: 'strength',
    equipment: 'dumbbell',
    mode: 'strength',
    defaultKg: 12.5,
    voiceCue: 'Neutral-Grip Press',
    setup: 'Flat bench. Get the dumbbells up the same way as the bench press, with your palms facing each other.',
    cues: [
      'Palms face each other the whole time, elbows close to your sides.',
      'Pause just above your chest. Don’t bounce.',
      'Press up until your arms are straight.'
    ],
    stopIf: FRONT_SHOULDER_STOP_IF,
    defaultPrescription: { sets: 3, reps: '10-12', restSec: 60, holdSec: 0 },
    swaps: {
      wrists: ['lat_pulldown_wide', 'chest_supported_row']
    }
  },

  db_shoulder_press: {
    id: 'db_shoulder_press',
    name: 'Seated Dumbbell Shoulder Press',
    category: 'strength',
    equipment: 'dumbbell',
    mode: 'strength',
    defaultKg: 7.5,
    voiceCue: 'Seated Shoulder Press',
    setup:
      'Set the backrest one notch below fully upright. Sit with the dumbbells on your thighs, then lift them to shoulder height one at a time.',
    cues: [
      'Press the dumbbells up and slightly in until your arms are straight.',
      'Keep your elbows slightly in front of your body, not straight out to the sides.',
      'Lower to about ear height. Keep your lower back against the pad; don’t arch.'
    ],
    stopIf: 'A pinch or pain in your shoulder.',
    defaultPrescription: { sets: 3, reps: '10-12', restSec: 65, holdSec: 0 },
    swaps: {
      shoulder: ['db_neutral_bench', 'chest_supported_row'],
      lowerBack: ['chest_supported_row', 'lat_pulldown_wide'],
      wrists: ['lat_pulldown_wide', 'cable_face_pull']
    }
  },

  db_row: {
    id: 'db_row',
    name: 'Bench-Supported Dumbbell Row',
    category: 'strength',
    equipment: 'dumbbell',
    mode: 'strength',
    defaultKg: 15,
    voiceCue: 'Dumbbell Rows',
    setup:
      'Put one knee and the same-side hand on a flat bench, back flat like a table. Dumbbell in your other hand, arm hanging straight.',
    cues: [
      'Pull the dumbbell up toward your hip pocket.',
      'Don’t shrug toward your ear.',
      'Lower it all the way to feel a stretch. Do all reps on one side, then switch: that’s one set.'
    ],
    stopIf: 'Lower-back pain.',
    defaultPrescription: { sets: 3, reps: '10-12 / side', restSec: 60, holdSec: 0 },
    swaps: {
      lowerBack: ['chest_supported_row', 'lat_pulldown_wide'],
      wrists: ['cable_face_pull']
    }
  },

  chest_supported_row: {
    id: 'chest_supported_row',
    name: 'Chest-Supported Incline Row',
    category: 'strength',
    equipment: 'dumbbell',
    mode: 'strength',
    defaultKg: 10,
    voiceCue: 'Chest-Supported Rows',
    setup:
      'Set a bench to a 30–45° incline and lie chest-down on it, a dumbbell in each hand hanging straight down.',
    cues: [
      'Pull your elbows back and squeeze your shoulder blades together for 1 second.',
      'Lower slowly until your arms are straight.',
      'Keep your chin tucked and look at the floor.'
    ],
    defaultPrescription: { sets: 3, reps: '10-12', restSec: 60, holdSec: 0 },
    swaps: {
      wrists: ['cable_face_pull']
    }
  },

  lat_pulldown_wide: {
    id: 'lat_pulldown_wide',
    name: 'Wide-Grip Lat Pull-Down',
    category: 'strength',
    equipment: 'cable',
    mode: 'strength',
    defaultKg: 35,
    voiceCue: 'Wide Lat Pull-Down',
    setup:
      'Set the thigh pad so your legs are locked in snugly (tall people: usually the highest setting). Stand to grab the bar just wider than your shoulders, then sit down with it.',
    cues: [
      'Pull your shoulders down first, then pull your elbows down toward your hips.',
      'Bring the bar to your upper chest. Never behind your head.',
      'Let it rise slowly until your arms are straight.'
    ],
    stopIf: 'A pinch in your shoulder.',
    defaultPrescription: { sets: 3, reps: '10-12', restSec: 60, holdSec: 0 },
    swaps: {
      shoulder: ['chest_supported_row', 'cable_face_pull'],
      wrists: ['cable_face_pull']
    }
  },

  lat_pulldown_underhand: {
    id: 'lat_pulldown_underhand',
    name: 'Underhand Close-Grip Pull-Down',
    category: 'strength',
    equipment: 'cable',
    mode: 'strength',
    defaultKg: 35,
    voiceCue: 'Underhand Pull-Down',
    setup:
      'Same seat and thigh pad as the wide pull-down. Grab the bar with your palms facing you, hands shoulder-width apart.',
    cues: [
      'Chest up. Pull your elbows down past your ribs to bring the bar to your lower chest.',
      'Let it rise slowly (about 2 seconds) until your arms are straight.',
      'Don’t swing your body to move the weight.'
    ],
    stopIf: 'A pinch in your shoulder or elbow.',
    defaultPrescription: { sets: 3, reps: '8-10', restSec: 65, holdSec: 0 },
    swaps: {
      shoulder: ['chest_supported_row', 'cable_face_pull'],
      wrists: ['lat_pulldown_wide', 'chest_supported_row']
    }
  },

  cable_face_pull: {
    id: 'cable_face_pull',
    name: 'High-Cable Rope Face Pulls',
    category: 'strength',
    equipment: 'cable',
    mode: 'strength',
    defaultKg: 10,
    voiceCue: 'Cable Face Pulls',
    setup:
      'Attach the rope. Move the pulley to eye height: pull the pin out, slide it, push the pin back in. Hold the rope ends with your thumbs pointing back toward you.',
    cues: [
      'Pull the rope toward your forehead, pulling the ends apart.',
      'Finish with your hands beside your ears.',
      'Pause 1 second, then let it back slowly.'
    ],
    stopIf: 'Shoulder pain.',
    defaultPrescription: { sets: 2, reps: '15', restSec: 45, holdSec: 0 }
  },

  // --- CORE & TRUNK STABILITY ---
  cable_wood_chop: {
    id: 'cable_wood_chop',
    name: 'Mid-Cable Wood Chops',
    category: 'core',
    equipment: 'cable',
    mode: 'strength',
    defaultKg: 10,
    voiceCue: 'Cable Wood Chops',
    setup:
      'Move the pulley to chest height (pull the pin, slide it, push it back in) and attach a single handle. Stand side-on to the machine, feet wide.',
    cues: [
      'Hold the handle with both hands, arms almost straight.',
      'Turn your chest and shoulders together away from the machine, letting your back foot pivot.',
      'Return slowly. Do all reps on one side, then switch: that’s one set.'
    ],
    stopIf: 'Lower-back pain.',
    defaultPrescription: { sets: 2, reps: '15 / side', restSec: 50, holdSec: 0 },
    swaps: {
      lowerBack: ['forearm_plank', 'dead_bug'],
      shoulder: ['dead_bug', 'dip_leg_raise'],
      wrists: ['dead_bug']
    }
  },

  plank_pushup: {
    id: 'plank_pushup',
    name: 'High Plank Hold',
    category: 'core',
    equipment: 'bodyweight',
    mode: 'strength',
    defaultKg: 0,
    holdSec: 30,
    voiceCue: 'High plank hold',
    setup:
      'Hands under your shoulders on a mat, legs straight behind you, feet a little wider than your hips. Knees down is fine.',
    cues: [
      'Squeeze your bum and keep your body in a straight line.',
      'Push the floor away so your upper back doesn’t sag.',
      'Breathe steadily. Don’t hold your breath.'
    ],
    stopIf: 'Your lower back sags or aches, or your wrists hurt.',
    defaultPrescription: { sets: 3, reps: '30s work', restSec: 45, holdSec: 30 },
    swaps: {
      wrists: ['forearm_plank', 'dip_leg_raise'],
      shoulder: ['dead_bug', 'dip_leg_raise'],
      lowerBack: ['dead_bug']
    }
  },

  plank_shoulder_tap: {
    id: 'plank_shoulder_tap',
    name: 'Plank Shoulder Taps',
    category: 'core',
    equipment: 'bodyweight',
    mode: 'strength',
    defaultKg: 0,
    holdSec: 30,
    voiceCue: 'Plank Shoulder Taps',
    setup: 'High plank: hands under your shoulders, feet wider than your hips. Knees down is fine.',
    cues: [
      'Lift one hand and slowly tap the opposite shoulder.',
      'Keep your hips still. Don’t rock side to side.',
      'Alternate sides until the timer ends.'
    ],
    stopIf: 'Your lower back sags or aches, or your wrists hurt.',
    defaultPrescription: { sets: 3, reps: '30s hold', restSec: 45, holdSec: 30 },
    swaps: {
      wrists: ['forearm_plank', 'dead_bug'],
      shoulder: ['dead_bug', 'dip_leg_raise'],
      lowerBack: ['dead_bug']
    }
  },

  forearm_plank: {
    id: 'forearm_plank',
    name: 'Forearm Plank',
    category: 'core',
    equipment: 'bodyweight',
    mode: 'strength',
    defaultKg: 0,
    holdSec: 35,
    voiceCue: 'Forearm Plank',
    setup: 'Forearms on a mat, elbows under your shoulders, legs straight behind you. Knees down is fine.',
    cues: [
      'Squeeze your thighs and bum; keep your body in a straight line.',
      'Gently pull your elbows toward your toes without moving them.',
      'Look at the floor just ahead of your hands.'
    ],
    stopIf: 'Your lower back sags or aches.',
    defaultPrescription: { sets: 3, reps: '35s hold', restSec: 45, holdSec: 35 },
    swaps: {
      shoulder: ['dead_bug'],
      lowerBack: ['dead_bug']
    }
  },

  dip_leg_raise: {
    id: 'dip_leg_raise',
    name: 'Dip-Station Leg Raises',
    category: 'core',
    equipment: 'dipstation',
    mode: 'strength',
    defaultKg: 0,
    voiceCue: 'Dip Station Leg Raises',
    setup:
      'Step up into the dip station (the tall frame with two padded arm rests). Forearms on the pads, hands on the grips, legs hanging.',
    cues: [
      'Press down through your forearms so your shoulders stay away from your ears.',
      'Lift your knees toward your chest, then curl your hips up slightly.',
      'Lower slowly (about 2 seconds). Bent knees are fine.'
    ],
    stopIf: 'Lower-back or shoulder pain.',
    defaultPrescription: { sets: 2, reps: '15', restSec: 50, holdSec: 0 },
    swaps: {
      shoulder: ['dead_bug'],
      lowerBack: ['dead_bug']
    }
  },

  dead_bug: {
    id: 'dead_bug',
    name: 'Dead Bugs',
    category: 'core',
    equipment: 'bodyweight',
    mode: 'strength',
    defaultKg: 0,
    voiceCue: 'Controlled Dead Bugs',
    setup: 'Lie on your back on a mat. Arms pointing at the ceiling, knees bent at 90° above your hips.',
    cues: [
      'Press your lower back flat into the mat.',
      'Slowly straighten one leg and lower the opposite arm toward the floor while breathing out.',
      'Come back and switch sides. Keep your lower back flat the whole time.'
    ],
    defaultPrescription: { sets: 3, reps: '10 / side', restSec: 45, holdSec: 0 }
  }
};

export const PROGRAM_SESSIONS = [
  {
    id: 's1',
    number: 1,
    week: 1,
    title: 'Full-Body Foundation',
    subtitle: 'Dumbbell Compounds & Trunk Rotation',
    focus: 'strength',
    closerVoice: 'Session 1 complete. Strong start.',
    items: [
      { exerciseId: 'warmup_treadmill', priority: 'warmup', durationSec: 480 },
      { exerciseId: 'db_bench_press', priority: 'primary', sets: 3, reps: '10-12', restSec: 65, canAddChargedSet: true },
      { exerciseId: 'goblet_squat', priority: 'primary', sets: 3, reps: '10-12', restSec: 65 },
      { exerciseId: 'db_row', priority: 'secondary', sets: 3, reps: '10-12 / side', restSec: 60 },
      { exerciseId: 'db_rdl', priority: 'secondary', sets: 3, reps: '10-12', restSec: 65 },
      { exerciseId: 'cable_wood_chop', priority: 'accessory', sets: 2, reps: '15 / side', restSec: 50 }
    ]
  },

  {
    id: 's2',
    number: 2,
    week: 1,
    title: 'Conditioning & Power',
    subtitle: 'Uphill Walk + Rower Intervals & Kettlebell',
    focus: 'cardio',
    closerVoice: 'Session 2 done. Engine upgraded.',
    items: [
      { exerciseId: 'warmup_row', priority: 'warmup', durationSec: 300 },
      {
        exerciseId: 'treadmill_intervals',
        priority: 'primary',
        rounds: 4,
        workSec: 120,
        restSec: 60,
        workLabel: 'Fast uphill walk',
        restLabel: 'Easy flat walk'
      },
      {
        exerciseId: 'rowing_intervals',
        priority: 'primary',
        rounds: 3,
        workSec: 60,
        restSec: 120,
        workLabel: 'Strong pace',
        restLabel: 'Easy paddle'
      },
      { exerciseId: 'kb_deadlift', priority: 'secondary', sets: 3, reps: '10', restSec: 60, canAddChargedSet: true },
      { exerciseId: 'plank_pushup', priority: 'accessory', sets: 3, reps: '30s work', holdSec: 30, restSec: 45 }
    ]
  },

  {
    id: 's3',
    number: 3,
    week: 1,
    title: 'Active Recovery Walk',
    subtitle: 'Outdoor Aerobic Flush',
    focus: 'recovery',
    closerVoice: 'Recovery logged. Ready for upper body.',
    items: [
      { exerciseId: 'river_walk', priority: 'primary', durationSec: 1800 }
    ]
  },

  {
    id: 's4',
    number: 4,
    week: 1,
    title: 'Upper Body Push & Pull',
    subtitle: 'Pressing Angles & Upper-Back Balance',
    focus: 'strength',
    closerVoice: 'Upper body session locked in.',
    items: [
      { exerciseId: 'warmup_treadmill', priority: 'warmup', durationSec: 480 },
      { exerciseId: 'db_shoulder_press', priority: 'primary', sets: 3, reps: '10-12', restSec: 65, canAddChargedSet: true },
      { exerciseId: 'db_incline_press', priority: 'primary', sets: 3, reps: '10-12', restSec: 65 },
      { exerciseId: 'chest_supported_row', priority: 'secondary', sets: 3, reps: '10-12', restSec: 60 },
      { exerciseId: 'db_neutral_bench', priority: 'secondary', sets: 3, reps: '10-12', restSec: 60 },
      { exerciseId: 'dip_leg_raise', priority: 'accessory', sets: 2, reps: '15', restSec: 50 }
    ]
  },

  {
    id: 's5',
    number: 5,
    week: 1,
    title: 'Lower Body — Sled Focus',
    subtitle: 'Heavy Leg Press, Unilateral & Posterior Chain',
    focus: 'strength',
    closerVoice: 'Lower body complete. Rest well.',
    items: [
      { exerciseId: 'warmup_row', priority: 'warmup', durationSec: 300 },
      { exerciseId: 'leg_press', priority: 'primary', sets: 4, reps: '10-12', restSec: 75, canAddChargedSet: true },
      { exerciseId: 'split_squat', priority: 'primary', sets: 3, reps: '10 / leg', restSec: 65 },
      { exerciseId: 'db_rdl', priority: 'secondary', sets: 3, reps: '10-12', restSec: 65 },
      { exerciseId: 'glute_bridge_band', priority: 'secondary', sets: 3, reps: '15', restSec: 50 },
      { exerciseId: 'leg_press_calf', priority: 'accessory', sets: 2, reps: '15', restSec: 45 }
    ]
  },

  {
    id: 's6',
    number: 6,
    week: 1,
    title: 'Rowing & Core',
    subtitle: 'Rowing Intervals & Core',
    focus: 'cardio',
    closerVoice: 'Week 1 training complete. Awesome consistency.',
    items: [
      { exerciseId: 'warmup_row', priority: 'warmup', durationSec: 300 },
      {
        exerciseId: 'rowing_intervals',
        priority: 'primary',
        rounds: 5,
        workSec: 60,
        restSec: 120,
        workLabel: 'Strong pace',
        restLabel: 'Easy paddle'
      },
      { exerciseId: 'kb_deadlift', priority: 'primary', sets: 3, reps: '10', restSec: 60, canAddChargedSet: true },
      { exerciseId: 'cable_wood_chop', priority: 'secondary', sets: 3, reps: '15 / side', restSec: 50 },
      { exerciseId: 'forearm_plank', priority: 'accessory', sets: 2, reps: '35s hold', holdSec: 35, restSec: 45 }
    ]
  },

  {
    id: 's7',
    number: 7,
    week: 1,
    title: 'Weekend River Walk',
    subtitle: 'Easy-Pace Walk & Recovery',
    focus: 'recovery',
    closerVoice: 'Week 1 wrapped. On to Week 2.',
    items: [
      { exerciseId: 'river_walk', priority: 'primary', durationSec: 2100 }
    ]
  },

  {
    id: 's8',
    number: 8,
    week: 2,
    title: 'Full-Body Heavy Compound',
    subtitle: 'Leg Press, Overhead Drive & Vertical Pull',
    focus: 'strength',
    closerVoice: 'Session 8 crushed.',
    items: [
      { exerciseId: 'warmup_bike', priority: 'warmup', durationSec: 480 },
      { exerciseId: 'leg_press', priority: 'primary', sets: 3, reps: '10-12', restSec: 75, canAddChargedSet: true },
      { exerciseId: 'db_shoulder_press', priority: 'primary', sets: 3, reps: '10-12', restSec: 65 },
      { exerciseId: 'lat_pulldown_wide', priority: 'secondary', sets: 3, reps: '10-12', restSec: 60 },
      { exerciseId: 'band_side_steps', priority: 'accessory', sets: 3, reps: '15 / side', restSec: 45 },
      { exerciseId: 'cable_wood_chop', priority: 'secondary', sets: 2, reps: '15 / side', restSec: 50 }
    ]
  },

  {
    id: 's9',
    number: 9,
    week: 2,
    title: 'Mixed-Modal Conditioning',
    subtitle: 'Uphill Walk + Rower Intervals',
    focus: 'cardio',
    closerVoice: 'Conditioning complete. Serious stamina.',
    items: [
      { exerciseId: 'warmup_bike', priority: 'warmup', durationSec: 300 },
      {
        exerciseId: 'treadmill_intervals',
        priority: 'primary',
        rounds: 5,
        workSec: 120,
        restSec: 60,
        workLabel: 'Fast uphill walk',
        restLabel: 'Easy flat walk'
      },
      {
        exerciseId: 'rowing_intervals',
        priority: 'primary',
        rounds: 3,
        workSec: 60,
        restSec: 120,
        workLabel: 'Strong pace',
        restLabel: 'Easy paddle'
      },
      { exerciseId: 'plank_shoulder_tap', priority: 'secondary', sets: 3, reps: '30s hold', holdSec: 30, restSec: 45 }
    ]
  },

  {
    id: 's10',
    number: 10,
    week: 2,
    title: 'Upper Body Hypertrophy',
    subtitle: 'Incline Press & Dual-Grip Lat Pull-Downs',
    focus: 'strength',
    closerVoice: 'Upper body strength climbing.',
    items: [
      { exerciseId: 'warmup_row', priority: 'warmup', durationSec: 420 },
      { exerciseId: 'db_incline_press', priority: 'primary', sets: 3, reps: '10-12', restSec: 65, canAddChargedSet: true },
      { exerciseId: 'lat_pulldown_wide', priority: 'primary', sets: 3, reps: '10-12', restSec: 60 },
      { exerciseId: 'lat_pulldown_underhand', priority: 'secondary', sets: 3, reps: '8-10', restSec: 65 },
      { exerciseId: 'cable_face_pull', priority: 'accessory', sets: 2, reps: '15', restSec: 45 },
      { exerciseId: 'dip_leg_raise', priority: 'secondary', sets: 2, reps: '15', restSec: 50 }
    ]
  },

  {
    id: 's11',
    number: 11,
    week: 2,
    title: 'Lower Body Strength',
    subtitle: 'Heavy Sled Sets & Hip Stability',
    focus: 'strength',
    closerVoice: 'Heavy lower body session banked.',
    items: [
      { exerciseId: 'warmup_row', priority: 'warmup', durationSec: 300 },
      { exerciseId: 'leg_press', priority: 'primary', sets: 4, reps: '8-10', restSec: 80, canAddChargedSet: true },
      { exerciseId: 'split_squat', priority: 'primary', sets: 3, reps: '10 / leg', restSec: 65 },
      { exerciseId: 'db_rdl', priority: 'secondary', sets: 3, reps: '10-12', restSec: 65 },
      { exerciseId: 'glute_bridge_band', priority: 'secondary', sets: 3, reps: '15', restSec: 50 },
      { exerciseId: 'band_side_steps', priority: 'accessory', sets: 2, reps: '15 / side', restSec: 45 }
    ]
  },

  {
    id: 's12',
    number: 12,
    week: 2,
    title: 'Rowing & Kettlebell',
    subtitle: 'Rower Intervals & Kettlebell Deadlifts',
    focus: 'cardio',
    closerVoice: 'Peak conditioning finished.',
    items: [
      { exerciseId: 'warmup_row', priority: 'warmup', durationSec: 300 },
      {
        exerciseId: 'rowing_intervals',
        priority: 'primary',
        rounds: 5,
        workSec: 60,
        restSec: 120,
        workLabel: 'Strong pace',
        restLabel: 'Easy paddle'
      },
      { exerciseId: 'kb_deadlift', priority: 'primary', sets: 3, reps: '10', restSec: 60, canAddChargedSet: true },
      { exerciseId: 'plank_shoulder_tap', priority: 'secondary', sets: 3, reps: '30s hold', holdSec: 30, restSec: 45 }
    ]
  },

  {
    id: 's13',
    number: 13,
    week: 2,
    title: 'Mobility & Decompression',
    subtitle: 'Guided Yoga & Tissue Recovery',
    focus: 'recovery',
    closerVoice: 'Mobility complete. Primed for the cycle finale.',
    items: [
      { exerciseId: 'yoga_recovery', priority: 'primary', durationSec: 1500 }
    ]
  },

  {
    id: 's14',
    number: 14,
    week: 2,
    title: 'Full-Body Cycle Finale',
    subtitle: 'Benchmark Press, Sled, Row & Hinge',
    focus: 'strength',
    closerVoice: '14-session cycle complete. Next cycle unlocked.',
    items: [
      { exerciseId: 'warmup_row', priority: 'warmup', durationSec: 420 },
      { exerciseId: 'db_bench_press', priority: 'primary', sets: 3, reps: '10-12', restSec: 65, canAddChargedSet: true },
      { exerciseId: 'leg_press', priority: 'primary', sets: 3, reps: '10-12', restSec: 75 },
      { exerciseId: 'chest_supported_row', priority: 'secondary', sets: 3, reps: '10-12', restSec: 60 },
      { exerciseId: 'db_rdl', priority: 'secondary', sets: 3, reps: '10-12', restSec: 65 },
      { exerciseId: 'cable_wood_chop', priority: 'accessory', sets: 2, reps: '15 / side', restSec: 50 }
    ]
  }
];
