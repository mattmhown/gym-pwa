export const BODY_REGIONS = [
  {
    id: 'lowerBack',
    label: 'Lower Back',
    shortLabel: 'Back',
    detail: 'Eliminates spinal shear & hinge loads; swaps in sled, chest-supported & floor hip work.'
  },
  {
    id: 'shoulder',
    label: 'Shoulder',
    shortLabel: 'Shoulder',
    detail: 'Replaces overhead & deep-stretch pressing with neutral-grip & horizontal pulling.'
  },
  {
    id: 'knees',
    label: 'Knees',
    shortLabel: 'Knees',
    detail: 'Removes deep knee flexion & impact running; pivots to hip-hinge, glutes & low-impact ergs.'
  },
  {
    id: 'wrists',
    label: 'Wrists',
    shortLabel: 'Wrists',
    detail: 'Removes loaded wrist extension & floor planks; swaps in forearm, strap-friendly & supine work.'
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

export const EXERCISE_LIBRARY = {
  // --- WARM-UPS & STEADY RECOVERY ---
  warmup_treadmill: {
    id: 'warmup_treadmill',
    name: 'Incline Walk or Light Jog',
    category: 'cardio',
    equipment: 'treadmill',
    mode: 'steady',
    defaultKg: 0,
    voiceCue: 'Treadmill warm up',
    cues: [
      'Set 1–2% incline at a brisk walk or relaxed conversational jog.',
      'Let shoulders drop away from ears; swing arms naturally.',
      'Build core temperature steadily without chasing heart-rate spikes.'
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
    cues: [
      'Damper 4–5: sequence Legs → Hips → Arms on the drive, Arms → Hips → Legs back.',
      'Keep strokes smooth at 20–22 SPM with tall posture.',
      'Push through mid-foot before leaning back.'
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
    cues: [
      'Adjust saddle to hip height so knee retains a slight 15° bend at bottom.',
      'Spin smoothly at 75–85 RPM with light-moderate resistance.',
      'Keep upper body quiet and hands relaxed on the bars.'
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
    cues: [
      'Brisk, nasal-breathing pace—energizing rather than exhausting.',
      'Unclench jaw and lengthen stride gently from the hips.',
      'Clock stays accurate if you lock your phone, but the end chime only plays while IronPulse is open.'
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
    cues: [
      'Cycle slowly through hip flexors, thoracic rotations, and hamstring openers.',
      'Exhale 5–6 seconds into tight end-ranges; never force joint pinch.',
      'Spend final 3 minutes supine with deep diaphragmatic breaths.'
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
    cues: [
      'Supine 90/90 breathing, figure-4 glute stretch, and wall chest openers.',
      'Zero weight on wrists, knees, or lumbar spine.',
      'Move slowly between positions with long exhales.'
    ],
    defaultPrescription: { durationSec: 1200 }
  },

  // --- STRUCTURED INTERVALS ---
  treadmill_intervals: {
    id: 'treadmill_intervals',
    name: 'Treadmill Jog / Walk Intervals',
    category: 'cardio',
    equipment: 'treadmill',
    mode: 'intervals',
    defaultKg: 0,
    voiceCue: 'Treadmill intervals',
    cues: [
      'Work phase: crisp athletic run at RPE 7–8 (controlled breathing).',
      'Recovery phase: brisk walk to bring heart rate back under control.',
      'Land softly beneath your center of mass rather than over-striding.'
    ],
    defaultPrescription: {
      rounds: 4,
      workSec: 120,
      restSec: 60,
      workLabel: 'Crisp Jog',
      restLabel: 'Brisk Walk'
    },
    swaps: {
      knees: ['rowing_intervals', 'bike_intervals'],
      lowerBack: ['bike_intervals']
    }
  },

  rowing_intervals: {
    id: 'rowing_intervals',
    name: 'Rowing Erg Power Intervals',
    category: 'cardio',
    equipment: 'rower',
    mode: 'intervals',
    defaultKg: 0,
    voiceCue: 'Rowing intervals',
    cues: [
      'Sprint phase: drive hard with legs at 26–30 SPM, braced core.',
      'Cruise phase: lengthen recovery slide at 18–20 SPM to flush lactate.',
      'Keep chain level and wrists flat through every pull.'
    ],
    defaultPrescription: {
      rounds: 4,
      workSec: 60,
      restSec: 120,
      workLabel: 'Power Sprint',
      restLabel: 'Smooth Cruise'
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
    cues: [
      'Sprint phase: add 2–3 gears and hold 90+ RPM seated.',
      'Recovery phase: drop resistance and spin easy at 70 RPM.',
      'Zero joint impact—drive smoothly through the ball of the foot.'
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
    defaultKg: 105,
    voiceCue: 'Leg Press',
    cues: [
      'Place feet shoulder-width mid-sled; lock hips and lower back firmly into pad.',
      'Lower controlled to ~90° knee bend without tailbone curling off seat.',
      'Drive through whole foot and stop just shy of hard knee lockout.'
    ],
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
    defaultKg: 95,
    voiceCue: 'High-Foot Leg Press',
    cues: [
      'Set feet higher on the sled platform to shift load onto glutes and hamstrings.',
      'Keep sacrum glued to the pad; stop descent before any pelvic tuck.',
      'Push through heels with smooth, unhurried tempo.'
    ],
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
    cues: [
      'Place balls of feet solidly on bottom edge of sled with safety catches engaged.',
      'Keep knees softly micro-bent; pause 1 full second in deep stretch.',
      'Press high onto big-toe mound and squeeze at peak contraction.'
    ],
    defaultPrescription: { sets: 2, reps: '15', restSec: 45, holdSec: 0 }
  },

  goblet_squat: {
    id: 'goblet_squat',
    name: 'Dumbbell Goblet Squat',
    category: 'strength',
    equipment: 'dumbbell',
    mode: 'strength',
    defaultKg: 20,
    voiceCue: 'Goblet Squats',
    cues: [
      'Cup one dumbbell vertically tight against sternum; elbows tucked inward.',
      'Sit down *between* your hips while knees track over mid-toes.',
      'Brace ribs down and drive tall through midfoot.'
    ],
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
    defaultKg: 12.5,
    voiceCue: 'Split Squats',
    cues: [
      'Take a hip-width split stance (like standing on train tracks, not a tightrope).',
      'Lower straight down with slight forward torso lean until back knee hovers.',
      'Keep 80% of weight rooted through the front heel and midfoot.'
    ],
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
    defaultKg: 20,
    voiceCue: 'Romanian Deadlifts',
    cues: [
      'Unlock knees 15° and push hips straight back toward the wall behind you.',
      'Shave dumbbells down thighs to mid-shin—stop the instant hips stop moving back.',
      'Drive hips forward crisply and squeeze glutes without hyperextending spine.'
    ],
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
    cues: [
      'Loop band just above knees; plant heels a hand-span from glutes.',
      'Tuck ribs slightly, drive hips up, and press knees outward against band.',
      'Hold a hard 2-second glute squeeze at the top of every rep.'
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
    cues: [
      'Band above knees or ankles; sink into an athletic quarter-squat.',
      'Take controlled lateral steps without letting trailing foot snap inward.',
      'Keep toes pointed straight ahead—never rock torso side to side.'
    ],
    defaultPrescription: { sets: 3, reps: '15 / side', restSec: 45, holdSec: 0 }
  },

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

  // --- UPPER BODY PUSH & PULL ---
  db_bench_press: {
    id: 'db_bench_press',
    name: 'Flat Dumbbell Bench Press',
    category: 'strength',
    equipment: 'dumbbell',
    mode: 'strength',
    defaultKg: 20,
    voiceCue: 'Dumbbell Bench Press',
    cues: [
      'Pin shoulder blades down and back into bench; plant feet firmly.',
      'Lower with elbows angled ~45° from ribs—never flared 90° wide.',
      'Press smoothly up and slightly inward over mid-chest.'
    ],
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
    defaultKg: 17.5,
    voiceCue: 'Incline Dumbbell Press',
    cues: [
      'Set bench to a low 30° incline (1–2 notches up) to spare front delts.',
      'Lower dumbbells with a 2-second tempo toward upper-outer chest.',
      'Keep wrists stacked vertically directly over elbows.'
    ],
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
    defaultKg: 17.5,
    voiceCue: 'Neutral-Grip Press',
    cues: [
      'Palms face each other throughout; tuck elbows comfortably close to torso.',
      'Pause briefly an inch off chest to eliminate shoulder joint bounce.',
      'Drive triceps and pecs smoothly to lockout.'
    ],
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
    defaultKg: 15,
    voiceCue: 'Seated Shoulder Press',
    cues: [
      'Set bench one notch shy of vertical (~75–80°) and brace back flat.',
      'Press slightly in the scapular plane (elbows 30° forward of torso).',
      'Lower under control to chin/ear height without overarching ribs.'
    ],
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
    defaultKg: 20,
    voiceCue: 'Dumbbell Rows',
    cues: [
      'Post free hand firmly on flat/incline bench; spine flat and hips square.',
      'Sweep elbow back toward your hip pocket rather than shrugging toward ear.',
      'Let shoulder blade protract slightly at the bottom for full lat stretch.'
    ],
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
    defaultKg: 15,
    voiceCue: 'Chest-Supported Rows',
    cues: [
      'Lie chest-down on a 30–45° incline bench—zero lower-back strain.',
      'Drive elbows back and squeeze mid-back for 1 full second at the top.',
      'Keep chin tucked in neutral alignment with upper spine.'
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
    defaultKg: 45,
    voiceCue: 'Wide Lat Pull-Down',
    cues: [
      'Grip just outside shoulder width; lock thighs snugly under pad.',
      'Depress shoulder blades first, then drive elbows straight down toward hips.',
      'Pull bar cleanly to upper collarbone with minimal backward swing.'
    ],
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
    defaultKg: 50,
    voiceCue: 'Underhand Pull-Down',
    cues: [
      'Supinated palms-toward-you grip shoulder-width apart (replaces chin-ups).',
      'Keep chest proud and drive elbows tight past ribs to lower sternum.',
      'Control the 2-second eccentric all the way up for deep lower-lat stretch.'
    ],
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
    defaultKg: 20,
    voiceCue: 'Cable Face Pulls',
    cues: [
      'Set pulley at eye height; grip rope with thumbs pointing backward.',
      'Pull rope apart toward forehead while externally rotating knuckles back.',
      'Pause 1 second squeezing rear delts and upper back.'
    ],
    defaultPrescription: { sets: 2, reps: '15', restSec: 45, holdSec: 0 }
  },

  // --- CORE & TRUNK STABILITY ---
  cable_wood_chop: {
    id: 'cable_wood_chop',
    name: 'Mid-Cable Wood Chops',
    category: 'core',
    equipment: 'cable',
    mode: 'strength',
    defaultKg: 15,
    voiceCue: 'Cable Wood Chops',
    cues: [
      'Set pulley to sternum height; stand perpendicular with wide athletic base.',
      'Rotate ribs and shoulders smoothly as one unit—pivot trailing foot slightly.',
      'Resist the weight slowly on the return—that eccentric phase builds obliques.'
    ],
    defaultPrescription: { sets: 2, reps: '15 / side', restSec: 50, holdSec: 0 },
    swaps: {
      lowerBack: ['forearm_plank', 'dead_bug'],
      shoulder: ['dead_bug', 'dip_leg_raise'],
      wrists: ['dead_bug']
    }
  },

  plank_pushup: {
    id: 'plank_pushup',
    name: 'Commando Plank Hold & Press',
    category: 'core',
    equipment: 'bodyweight',
    mode: 'strength',
    defaultKg: 0,
    holdSec: 30,
    voiceCue: 'Plank Hold and Press',
    cues: [
      'Set feet wide for anti-rotation stability; squeeze glutes hard.',
      'Alternate smooth forearm-to-hand transitions or hold rigid high plank.',
      'Pretend a glass of water is balanced cleanly on your lower back.'
    ],
    defaultPrescription: { sets: 3, reps: '30s work', restSec: 45, holdSec: 30 },
    swaps: {
      wrists: ['forearm_plank', 'dip_leg_raise'],
      shoulder: ['dead_bug', 'dip_leg_raise'],
      lowerBack: ['dead_bug']
    }
  },

  plank_shoulder_tap: {
    id: 'plank_shoulder_tap',
    name: 'Anti-Rotation Plank Shoulder Taps',
    category: 'core',
    equipment: 'bodyweight',
    mode: 'strength',
    defaultKg: 0,
    holdSec: 30,
    voiceCue: 'Plank Shoulder Taps',
    cues: [
      'Hands directly under shoulders, feet wider than hips.',
      'Tap opposite shoulder slowly—zero hip sway side to side.',
      'Exhale sharply through pursed lips on each hand lift.'
    ],
    defaultPrescription: { sets: 3, reps: '30s hold', restSec: 45, holdSec: 30 },
    swaps: {
      wrists: ['forearm_plank', 'dead_bug'],
      shoulder: ['dead_bug', 'dip_leg_raise'],
      lowerBack: ['dead_bug']
    }
  },

  forearm_plank: {
    id: 'forearm_plank',
    name: 'Hard-Style Forearm Plank',
    category: 'core',
    equipment: 'bodyweight',
    mode: 'strength',
    defaultKg: 0,
    holdSec: 35,
    voiceCue: 'Forearm Plank',
    cues: [
      'Elbows stacked under shoulders—zero wrist extension.',
      'Pull elbows isometrically toward toes while squeezing quads and glutes.',
      'Keep neck neutral looking straight at your thumbs.'
    ],
    defaultPrescription: { sets: 3, reps: '35s hold', restSec: 45, holdSec: 35 },
    swaps: {
      shoulder: ['dead_bug'],
      lowerBack: ['dead_bug']
    }
  },

  dip_leg_raise: {
    id: 'dip_leg_raise',
    name: 'Dip-Station Forearm Leg Raises',
    category: 'core',
    equipment: 'dipstation',
    mode: 'strength',
    defaultKg: 0,
    voiceCue: 'Dip Station Leg Raises',
    cues: [
      'Press forearms down into pads so shoulders stay packed away from ears.',
      'Curl pelvis upward at the top rather than just swinging hip flexors.',
      'Lower legs with a 2-second negative—bend knees slightly if form fatigues.'
    ],
    defaultPrescription: { sets: 2, reps: '15', restSec: 50, holdSec: 0 },
    swaps: {
      shoulder: ['dead_bug'],
      lowerBack: ['dead_bug']
    }
  },

  dead_bug: {
    id: 'dead_bug',
    name: 'Controlled Supine Dead Bugs',
    category: 'core',
    equipment: 'bodyweight',
    mode: 'strength',
    defaultKg: 0,
    voiceCue: 'Controlled Dead Bugs',
    cues: [
      'Flatten lower back firmly into mat—crush any air gap under lumbar spine.',
      'Extend opposite arm and heel 2 inches off floor while exhaling fully.',
      'Zero wrist, shoulder, knee, or spinal load—pure deep anterior core.'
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
    subtitle: 'Treadmill + Rower Intervals & Hinges',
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
        workLabel: 'Crisp Jog',
        restLabel: 'Brisk Walk'
      },
      {
        exerciseId: 'rowing_intervals',
        priority: 'primary',
        rounds: 3,
        workSec: 60,
        restSec: 120,
        workLabel: 'Power Sprint',
        restLabel: 'Smooth Cruise'
      },
      { exerciseId: 'kb_swing', priority: 'secondary', sets: 3, reps: '15', restSec: 60, canAddChargedSet: true },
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
    title: 'Rowing Erg & Core Power',
    subtitle: '5-Round Erg Sprints & Rotational Core',
    focus: 'cardio',
    closerVoice: 'Week 1 training complete. Awesome consistency.',
    items: [
      {
        exerciseId: 'rowing_intervals',
        priority: 'primary',
        rounds: 5,
        workSec: 60,
        restSec: 120,
        workLabel: 'Power Sprint',
        restLabel: 'Smooth Cruise'
      },
      { exerciseId: 'kb_swing', priority: 'primary', sets: 3, reps: '15', restSec: 60, canAddChargedSet: true },
      { exerciseId: 'cable_wood_chop', priority: 'secondary', sets: 3, reps: '15 / side', restSec: 50 },
      { exerciseId: 'forearm_plank', priority: 'accessory', sets: 2, reps: '35s hold', holdSec: 35, restSec: 45 }
    ]
  },

  {
    id: 's7',
    number: 7,
    week: 1,
    title: 'Weekend River Walk',
    subtitle: 'Zone 2 Circulation & Recovery',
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
    subtitle: 'Extended Treadmill + Rower Intervals',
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
        workLabel: 'Crisp Jog',
        restLabel: 'Brisk Walk'
      },
      {
        exerciseId: 'rowing_intervals',
        priority: 'primary',
        rounds: 3,
        workSec: 60,
        restSec: 120,
        workLabel: 'Power Sprint',
        restLabel: 'Smooth Cruise'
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
    title: 'Lower Body Overload',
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
    title: 'Peak Erg & Kettlebell',
    subtitle: 'High-Output Rower Sprints & Ballistics',
    focus: 'cardio',
    closerVoice: 'Peak conditioning finished.',
    items: [
      {
        exerciseId: 'rowing_intervals',
        priority: 'primary',
        rounds: 5,
        workSec: 60,
        restSec: 120,
        workLabel: 'Power Sprint',
        restLabel: 'Smooth Cruise'
      },
      { exerciseId: 'kb_swing', priority: 'primary', sets: 4, reps: '15', restSec: 60, canAddChargedSet: true },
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
