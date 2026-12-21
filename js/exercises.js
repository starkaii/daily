// Exercise library, how-to tips, and the weekly plan generator.
// eq: 'b' = no equipment, 'd' = dumbbells, 'g' = gym (barbell, cables, machines)
// p = movement pattern, a = demo animation (see demo.js), w = weight shown in the demo

const X = (id, name, p, m, eq, a, tips, extra = {}) => ({ id, name, p, m, eq, a, tips, ...extra });

export const EXERCISES = [
  // Chest / horizontal push
  X('pushup', 'Push-ups', 'pushH', 'Chest', 'b', 'pushup', ['Hands a bit wider than shoulders', 'Body straight like a plank', 'Chest almost touches the floor, then push up'], ),
  X('feet-up-pushup', 'Feet-Elevated Push-ups', 'pushH', 'Chest', 'b', 'pushup', ['Feet on a bed or chair', 'Keep your hips from sagging', 'Lower slowly, push up hard']),
  X('db-bench', 'Dumbbell Bench Press', 'pushH', 'Chest', 'd', 'bench', ['Lie flat, dumbbells over your chest', 'Lower to chest level, elbows at 45°', 'Press straight up'], { w: 1 }),
  X('incline-db', 'Incline Dumbbell Press', 'pushH', 'Chest', 'd', 'bench', ['Bench tilted up a little', 'Lower to upper chest', 'Press up and slightly back'], { w: 1 }),
  X('bench', 'Barbell Bench Press', 'pushH', 'Chest', 'g', 'bench', ['Eyes under the bar, feet flat', 'Lower to mid-chest', 'Press up. Use a spotter for heavy sets'], { w: 1 }),
  X('chest-press', 'Machine Chest Press', 'pushH', 'Chest', 'g', 'bench', ['Handles at chest height', 'Push out until arms are almost straight', 'Come back slowly'], { w: 1 }),
  X('cable-fly', 'Cable Chest Fly', 'pushH', 'Chest', 'g', 'bench', ['Slight bend in your elbows', 'Bring hands together in front of chest', 'Open back up slowly'], { acc: true }),
  // Shoulders / vertical push
  X('pike-pushup', 'Pike Push-ups', 'pushV', 'Shoulders', 'b', 'pike', ['Hips high, body makes an upside-down V', 'Lower your head toward the floor', 'Push back up'], ),
  X('db-ohp', 'Dumbbell Shoulder Press', 'pushV', 'Shoulders', 'd', 'ohp', ['Dumbbells at shoulder height', 'Press straight overhead', 'Don\'t lean back'], { w: 1 }),
  X('arnold', 'Arnold Press', 'pushV', 'Shoulders', 'd', 'ohp', ['Start palms facing you', 'Twist palms forward as you press up', 'Reverse on the way down'], { w: 1 }),
  X('ohp', 'Barbell Overhead Press', 'pushV', 'Shoulders', 'g', 'ohp', ['Bar on front of shoulders', 'Squeeze glutes, press straight up', 'Move head back so the bar passes'], { w: 1 }),
  X('machine-ohp', 'Machine Shoulder Press', 'pushV', 'Shoulders', 'g', 'ohp', ['Handles at shoulder height', 'Press up until arms are almost straight', 'Lower slowly'], { w: 1 }),
  // Back / horizontal pull
  X('table-row', 'Inverted Rows (under a table)', 'pullH', 'Back', 'b', 'row', ['Lie under a sturdy table, grab the edge', 'Pull your chest up to it', 'Keep your body straight'], ),
  X('door-row', 'Doorframe Rows', 'pullH', 'Back', 'b', 'row', ['Hold both sides of a doorframe', 'Lean back with straight arms', 'Pull your chest to the frame'], ),
  X('db-row', 'One-Arm Dumbbell Row', 'pullH', 'Back', 'd', 'row', ['One hand and knee on a bench', 'Pull the dumbbell to your hip', 'Squeeze your back at the top'], { w: 1 }),
  X('chest-supported-row', 'Chest-Supported Dumbbell Row', 'pullH', 'Back', 'd', 'row', ['Lie face down on an inclined bench', 'Pull both dumbbells up', 'Squeeze shoulder blades together'], { w: 1 }),
  X('bb-row', 'Barbell Row', 'pullH', 'Back', 'g', 'row', ['Hinge forward, back flat', 'Pull the bar to your belly button', 'Lower with control'], { w: 1 }),
  X('cable-row', 'Seated Cable Row', 'pullH', 'Back', 'g', 'seatedrow', ['Sit tall, slight bend in knees', 'Pull the handle to your stomach', 'Let arms stretch forward slowly'], ),
  // Back / vertical pull
  X('pullup', 'Pull-ups (or negatives)', 'pullV', 'Back', 'b', 'pullup', ['Hang with arms straight', 'Pull until your chin passes the bar', 'Can\'t do one yet? Jump up and lower slowly'], ),
  X('superman', 'Superman Pulls', 'pullV', 'Back', 'b', 'superman', ['Lie face down, arms forward', 'Lift arms, chest and legs a little', 'Pull elbows back, then reach out'], ),
  X('db-pullover', 'Dumbbell Pullover', 'pullV', 'Back', 'd', 'pullover', ['Lie on a bench, dumbbell over chest', 'Lower it back behind your head', 'Pull it back over your chest'], { w: 1 }),
  X('lat-pulldown', 'Lat Pulldown', 'pullV', 'Back', 'g', 'pullup', ['Grip a bit wider than shoulders', 'Pull the bar to your upper chest', 'Let it rise slowly'], ),
  X('assisted-pullup', 'Assisted Pull-up Machine', 'pullV', 'Back', 'g', 'pullup', ['More weight = more help', 'Pull chin over the handles', 'Lower all the way down'], ),
  // Legs / squat
  X('bw-squat', 'Bodyweight Squats', 'squat', 'Legs', 'b', 'squat', ['Feet shoulder-width apart', 'Sit back like into a chair', 'Knees follow your toes, chest up'], ),
  X('jump-squat', 'Jump Squats', 'squat', 'Legs', 'b', 'squat', ['Squat down', 'Jump up as high as you can', 'Land softly and go right into the next one'], ),
  X('goblet', 'Goblet Squat', 'squat', 'Legs', 'd', 'goblet', ['Hold one dumbbell at your chest', 'Squat down between your knees', 'Push through your heels to stand'], { w: 1 }),
  X('back-squat', 'Barbell Back Squat', 'squat', 'Legs', 'g', 'backsquat', ['Bar on upper back, not your neck', 'Squat until thighs are parallel', 'Drive up, chest stays up'], { w: 1 }),
  X('leg-press', 'Leg Press', 'squat', 'Legs', 'g', 'squat', ['Feet shoulder-width on the plate', 'Lower until knees are at 90°', 'Push back up. Don\'t lock your knees'], ),
  // Legs / hinge
  X('glute-bridge', 'Glute Bridges', 'hinge', 'Glutes', 'b', 'bridge', ['Lie on back, knees bent', 'Push hips up to the ceiling', 'Squeeze glutes at the top'], ),
  X('sl-hinge', 'Single-Leg Hip Hinge', 'hinge', 'Hamstrings', 'b', 'hinge', ['Stand on one leg', 'Tip forward, other leg goes back', 'Back flat, then stand up tall'], ),
  X('db-rdl', 'Dumbbell Romanian Deadlift', 'hinge', 'Hamstrings', 'd', 'hinge', ['Knees soft, push hips back', 'Slide dumbbells down your legs', 'Feel the stretch, then stand up'], { w: 1 }),
  X('deadlift', 'Deadlift', 'hinge', 'Back & Legs', 'g', 'hinge', ['Bar over the middle of your feet', 'Flat back, push the floor away', 'Stand tall, then lower with control'], { w: 1 }),
  X('hip-thrust', 'Barbell Hip Thrust', 'hinge', 'Glutes', 'g', 'bridge', ['Upper back on a bench, bar on hips', 'Push hips up until flat', 'Squeeze glutes, lower slowly'], { w: 1 }),
  X('leg-curl', 'Leg Curl Machine', 'hinge', 'Hamstrings', 'g', 'legcurl', ['Pad just above your heels', 'Curl heels toward your butt', 'Lower slowly'], { acc: true }),
  // Legs / single leg
  X('lunge', 'Walking Lunges', 'lunge', 'Legs', 'b', 'lunge', ['Big step forward', 'Back knee drops toward the floor', 'Push up and step into the next one'], ),
  X('split-squat', 'Bulgarian Split Squat', 'lunge', 'Legs', 'b', 'lunge', ['Back foot up on a bench or bed', 'Drop straight down', 'Front knee stays over your foot'], ),
  X('db-lunge', 'Dumbbell Reverse Lunge', 'lunge', 'Legs', 'd', 'lunge', ['Hold dumbbells at your sides', 'Step back and lower your knee', 'Push through the front heel to stand'], { w: 1 }),
  X('step-up', 'Dumbbell Step-ups', 'lunge', 'Legs', 'd', 'lunge', ['One foot on a sturdy box or step', 'Push through that foot to stand up', 'Step down slowly'], { w: 1 }),
  X('leg-ext', 'Leg Extension Machine', 'lunge', 'Quads', 'g', 'legext', ['Pad on front of ankles', 'Straighten your legs', 'Lower slowly'], { acc: true }),
  // Core
  X('plank', 'Plank', 'core', 'Core', 'b', 'plank', ['Elbows under shoulders', 'Body straight from head to heels', 'Squeeze abs and breathe'], { timed: true }),
  X('dead-bug', 'Dead Bugs', 'core', 'Core', 'b', 'deadbug', ['On your back, arms up, knees bent', 'Stretch out one arm and the other leg', 'Keep your lower back on the floor'], ),
  X('leg-raise', 'Lying Leg Raises', 'core', 'Core', 'b', 'legraise', ['Lie flat, legs straight', 'Raise legs to vertical', 'Lower slowly without touching the floor'], ),
  X('bicycle', 'Bicycle Crunches', 'core', 'Core', 'b', 'deadbug', ['Hands behind head', 'Elbow to the opposite knee', 'Switch sides like pedaling'], ),
  X('russian-twist', 'Weighted Russian Twists', 'core', 'Core', 'd', 'twist', ['Sit, lean back a little', 'Twist side to side with the weight', 'Lift feet to make it harder'], { w: 1 }),
  X('cable-crunch', 'Cable Crunch', 'core', 'Core', 'g', 'crunch', ['Kneel, hold the rope by your head', 'Crunch down using your abs', 'Come back up slowly'], ),
  // Arms
  X('chinup', 'Chin-ups', 'bi', 'Biceps', 'b', 'pullup', ['Palms face you', 'Pull your chin over the bar', 'Lower all the way down'], ),
  X('db-curl', 'Dumbbell Curls', 'bi', 'Biceps', 'd', 'curl', ['Elbows tight at your sides', 'Curl the weights up', 'Lower slowly, no swinging'], { w: 1 }),
  X('hammer', 'Hammer Curls', 'bi', 'Biceps', 'd', 'curl', ['Palms face each other', 'Curl up, keep elbows still', 'Lower slowly'], { w: 1 }),
  X('cable-curl', 'Cable Curls', 'bi', 'Biceps', 'g', 'curl', ['Stand close to the cable', 'Curl the bar up to your chest', 'Lower slowly'], ),
  X('bench-dip', 'Bench Dips', 'tri', 'Triceps', 'b', 'dip', ['Hands on a bench or chair behind you', 'Bend elbows to lower your body', 'Push back up'], ),
  X('diamond', 'Diamond Push-ups', 'tri', 'Triceps', 'b', 'pushup', ['Hands close, thumbs and fingers touching', 'Lower your chest to your hands', 'Push up with your triceps'], ),
  X('db-ext', 'Overhead Dumbbell Extension', 'tri', 'Triceps', 'd', 'triext', ['Hold one dumbbell overhead with both hands', 'Lower it behind your head', 'Straighten arms back up'], { w: 1 }),
  X('pushdown', 'Cable Tricep Pushdown', 'tri', 'Triceps', 'g', 'curl', ['Elbows pinned to your sides', 'Push the bar down until arms are straight', 'Let it rise to chest height'], ),
  // Side delts, calves
  X('lat-raise', 'Lateral Raises', 'delt', 'Shoulders', 'd', 'lateral', ['Light weights, slight bend in elbows', 'Raise arms out to shoulder height', 'Lower slowly'], { w: 1 }),
  X('cable-lat', 'Cable Lateral Raise', 'delt', 'Shoulders', 'g', 'lateral', ['Stand side-on to the cable', 'Raise your arm out to the side', 'Lower slowly'], ),
  X('calf-raise', 'Calf Raises', 'calf', 'Calves', 'b', 'calf', ['Stand on the edge of a step', 'Rise up on your toes', 'Lower heels below the step'], ),
  X('machine-calf', 'Machine Calf Raise', 'calf', 'Calves', 'g', 'calf', ['Balls of your feet on the platform', 'Push up as high as you can', 'Stretch down slowly'], ),
  // Conditioning
  X('burpee', 'Burpees', 'cardio', 'Conditioning', 'b', 'burpee', ['Squat, hands on the floor', 'Jump feet back to a plank', 'Jump feet in, then jump up'], ),
  X('mtn-climber', 'Mountain Climbers', 'cardio', 'Conditioning', 'b', 'mtn', ['Start in a push-up position', 'Drive knees to chest one at a time', 'Go fast, hips stay low'], { timed: true }),
  X('jacks', 'Jumping Jacks', 'cardio', 'Conditioning', 'b', 'jacks', ['Jump feet out, arms overhead', 'Jump back together', 'Keep a steady rhythm'], { timed: true }),
  X('db-swing', 'Dumbbell Swings', 'cardio', 'Conditioning', 'd', 'swing', ['Hold one dumbbell with both hands', 'Hinge and swing it between your legs', 'Snap hips forward to swing it up'], { w: 1 }),
  X('bike-sprint', 'Bike Sprints', 'cardio', 'Conditioning', 'g', 'bike', ['Pedal as hard as you can', 'Then go easy to recover', 'Repeat'], { timed: true }),
];

export const byId = (id) => EXERCISES.find((e) => e.id === id);
export const videoURL = (ex) => `https://www.youtube.com/results?search_query=${encodeURIComponent('how to do ' + ex.name + ' proper form')}`;

// ---------- Equipment you own ----------
export const GEAR = [
  ['dumbbells', 'Dumbbells', '🏋️'],
  ['kettlebell', 'Kettlebell', '🔔'],
  ['bench', 'Bench', '🪑'],
  ['barbell', 'Barbell & rack', '🏋️‍♂️'],
  ['pullupbar', 'Pull-up bar', '🚪'],
  ['cables', 'Cable machine', '🔗'],
  ['machines', 'Weight machines', '⚙️'],
  ['bike', 'Exercise bike', '🚲'],
];
export const GEAR_INFO = Object.fromEntries(GEAR.map(([k, label, emoji]) => [k, { label, emoji }]));
export const ALL_GEAR = GEAR.map(([k]) => k);

// What each exercise needs. 'a|b' means either one works. Not listed = nothing needed.
const NEEDS = {
  'pullup': ['pullupbar'], 'chinup': ['pullupbar'],
  'db-bench': ['dumbbells', 'bench'], 'incline-db': ['dumbbells', 'bench'], 'chest-supported-row': ['dumbbells', 'bench'], 'db-pullover': ['dumbbells|kettlebell', 'bench'],
  'db-ohp': ['dumbbells'], 'arnold': ['dumbbells'], 'db-row': ['dumbbells|kettlebell'], 'db-rdl': ['dumbbells|kettlebell'],
  'goblet': ['dumbbells|kettlebell'], 'db-lunge': ['dumbbells'], 'step-up': ['dumbbells'], 'russian-twist': ['dumbbells|kettlebell'],
  'db-curl': ['dumbbells'], 'hammer': ['dumbbells'], 'db-ext': ['dumbbells|kettlebell'], 'lat-raise': ['dumbbells'], 'db-swing': ['dumbbells|kettlebell'],
  'bench': ['barbell', 'bench'], 'ohp': ['barbell'], 'bb-row': ['barbell'], 'back-squat': ['barbell'], 'deadlift': ['barbell'], 'hip-thrust': ['barbell', 'bench'],
  'cable-fly': ['cables'], 'cable-row': ['cables'], 'lat-pulldown': ['cables'], 'cable-crunch': ['cables'], 'cable-curl': ['cables'], 'pushdown': ['cables'], 'cable-lat': ['cables'],
  'chest-press': ['machines'], 'machine-ohp': ['machines'], 'assisted-pullup': ['machines'], 'leg-press': ['machines'], 'leg-curl': ['machines'], 'leg-ext': ['machines'], 'machine-calf': ['machines'],
  'bike-sprint': ['bike'],
};
for (const e of EXERCISES) e.needs = NEEDS[e.id] || [];

// Step-by-step captions for exercises whose animation is shared with another move.
const STEPS = {
  'jump-squat': ['Squat down, arms back', 'Jump up as high as you can · breathe out'],
  'leg-press': ['Let the plate come toward you, knees to 90°', 'Push the plate away · breathe out'],
  'pushdown': ['Let the bar rise to chest height', 'Push down until your arms are straight · breathe out'],
  'cable-curl': ['Curl the bar up to your chest · breathe out', 'Lower slowly'],
  'lat-pulldown': ['Pull the bar down to your upper chest · breathe out', 'Let it rise slowly'],
  'assisted-pullup': ['Pull your chin over the handles · breathe out', 'Lower all the way down'],
  'chinup': ['Palms facing you, pull your chin over the bar · breathe out', 'Lower all the way down'],
  'chest-press': ['Let the handles come back to your chest', 'Push out · breathe out'],
  'cable-fly': ['Open your arms wide, slight bend in elbows', 'Hug the handles together · breathe out'],
  'diamond': ['Lower your chest to your hands', 'Push up with your triceps · breathe out'],
  'feet-up-pushup': ['Lower your chest, hips stay up', 'Push the floor away · breathe out'],
  'hip-thrust': ['Drive your hips up until flat · breathe out', 'Lower slowly'],
  'cable-crunch': ['Crunch down using your abs · breathe out', 'Come back up slowly'],
  'bicycle': ['Elbow to the opposite knee', 'Back to the middle', 'Now the other side', 'Back to the middle'],
  'mtn-climber': ['Drive one knee to your chest', 'Switch legs, fast'],
  'split-squat': ['Drop straight down on your front leg', 'Push up through your front heel · breathe out'],
  'step-up': ['Step up and stand tall · breathe out', 'Step down slowly'],
};
for (const e of EXERCISES) if (STEPS[e.id]) e.steps = STEPS[e.id];

// Older plans saved a level ('b', 'd', 'g') instead of a list.
export function gearOf(settings) {
  if (Array.isArray(settings.gear)) return settings.gear;
  return settings.equipment === 'g' ? [...ALL_GEAR] : settings.equipment === 'd' ? ['dumbbells', 'bench'] : [];
}
export function needsLabel(ex) {
  if (!ex.needs.length) return 'No equipment';
  return ex.needs.map((n) => n.split('|').map((g) => GEAR_INFO[g].label).join(' or ')).join(' + ');
}

const RANK = { b: 0, d: 1, g: 2 };
const gearList = (g) => (Array.isArray(g) ? g : gearOf({ equipment: g }));
export const canUse = (ex, gear) => {
  const have = gearList(gear);
  return ex.needs.every((n) => n.split('|').some((x) => have.includes(x)));
};
const FALLBACK = { delt: 'pushV', bi: 'pullH', tri: 'pushH', calf: 'squat' };

export const GOALS = {
  muscle: { label: 'Build muscle', main: [3, '8-10'], acc: [3, '10-12'], rest: 75 },
  strength: { label: 'Get stronger', main: [3, '5-6'], acc: [3, '8-10'], rest: 105 },
  fatloss: { label: 'Lose fat', main: [3, '12-15'], acc: [3, '15'], rest: 40 },
  general: { label: 'Get fit', main: [3, '8-12'], acc: [3, '10-12'], rest: 60 },
};

export const DAY_TYPES = {
  legs: { label: 'Legs', emoji: '🦵', sub: 'Quads, glutes, hamstrings & calves', patterns: ['squat', 'hinge', 'lunge', 'calf', 'core', 'squat', 'hinge'] },
  arms: { label: 'Arms', emoji: '💪', sub: 'Biceps, triceps, shoulders, chest & back', patterns: ['pushH', 'pullH', 'bi', 'tri', 'pushV', 'delt', 'bi', 'tri'] },
  full: { label: 'Full body', emoji: '🔥', sub: 'A bit of everything', patterns: ['squat', 'pushH', 'pullH', 'hinge', 'pushV', 'core', 'lunge'] },
  rest: { label: 'Rest', emoji: '😴', sub: 'Recover. A walk or stretching is great' },
};
export const TRAIN_TYPES = ['legs', 'arms', 'full'];

const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

function candidates(pattern, equipment) {
  let list = EXERCISES.filter((e) => e.p === pattern && canUse(e, equipment));
  if (!list.length && FALLBACK[pattern]) list = EXERCISES.filter((e) => e.p === FALLBACK[pattern] && canUse(e, equipment));
  return list;
}

// Roughly how long a list of exercises takes, in minutes (5 min warm-up included).
export function estimateMinutes(exercises, rest) {
  let sec = 5 * 60;
  for (const e of exercises) sec += e.sets * (40 + rest) + 60;
  return Math.round(sec / 60);
}

function makeEntry(ex, idx, goal) {
  const g = GOALS[goal];
  const [sets, reps] = idx < 2 ? g.main : g.acc;
  return { exId: ex.id, sets, reps: ex.timed ? (goal === 'fatloss' ? '40 sec' : '30-45 sec') : reps };
}

// Builds one day's workout that fits the time you picked.
export function generateDay(type, settings) {
  const { goal, minutes } = settings;
  const equipment = gearOf(settings);
  const info = DAY_TYPES[type];
  if (!info || !info.patterns) return [];
  const picked = new Set();
  const all = [];
  info.patterns.forEach((p, idx) => {
    let opts = candidates(p, equipment).filter((e) => !picked.has(e.id));
    if (idx < 2) {
      // Main lifts use your best equipment and skip small machine moves.
      const big = opts.filter((e) => !e.acc);
      const bestRank = Math.max(...big.map((e) => RANK[e.eq]));
      const best = big.filter((e) => RANK[e.eq] === bestRank);
      if (best.length) opts = best;
    }
    if (!opts.length) return;
    const ex = pickRandom(opts);
    picked.add(ex.id);
    all.push(makeEntry(ex, idx, goal));
  });
  const finisher = goal === 'fatloss' ? candidates('cardio', equipment) : [];
  const rest = GOALS[goal].rest;
  let best = null, bestDiff = Infinity;
  for (let n = 4; n <= all.length; n++) {
    let list = all.slice(0, n);
    if (finisher.length) list = [...all.slice(0, n - 1), makeEntry(pickRandom(finisher), 9, goal)];
    const diff = Math.abs(estimateMinutes(list, rest) - minutes);
    if (diff < bestDiff) { best = list; bestDiff = diff; }
  }
  return best || all;
}

// Random order of day types for 7 days. No type twice in a row.
// `fixed` keeps the first few days as they are (for reshuffling the rest of a week).
export function generateWeekTypes(restDays = 0, fixed = []) {
  const trainDays = 7 - restDays;
  const counts = { legs: Math.floor(trainDays / 3), arms: Math.floor(trainDays / 3), full: Math.floor(trainDays / 3), rest: restDays };
  const extra = [...TRAIN_TYPES].sort(() => Math.random() - 0.5);
  for (let i = 0; i < trainDays % 3; i++) counts[extra[i]]++;
  for (const t of fixed) if (counts[t] > 0) counts[t]--;

  for (let attempt = 0; attempt < 400; attempt++) {
    const left = { ...counts };
    const out = [...fixed];
    let ok = true;
    while (out.length < 7) {
      const prev = out[out.length - 1];
      const opts = Object.keys(left).filter((t) => left[t] > 0 && t !== prev);
      if (!opts.length) { ok = false; break; }
      // Favor types with more days left so the week stays balanced.
      const weighted = opts.flatMap((t) => Array(left[t]).fill(t));
      const t = pickRandom(weighted);
      out.push(t);
      left[t]--;
    }
    if (ok) return out;
  }
  // Fallback: just rotate.
  const out = [...fixed];
  while (out.length < 7) out.push(TRAIN_TYPES[out.length % 3]);
  return out;
}

// A few extra exercises that fit a day type, for adding to a workout.
// Spreads the picks over different movement types first, then fills up.
export function suggestFor(type, settings, excludeIds = [], n = 5) {
  const info = DAY_TYPES[type]?.patterns ? DAY_TYPES[type] : DAY_TYPES.full;
  const equipment = gearOf(settings);
  const patterns = [...new Set(info.patterns)];
  if (type === 'full' || !DAY_TYPES[type]?.patterns) patterns.push('cardio');
  const skip = new Set(excludeIds);
  const pool = EXERCISES.filter((e) => patterns.includes(e.p) && canUse(e, equipment) && !skip.has(e.id))
    .sort(() => Math.random() - 0.5);
  const out = [];
  const usedP = new Set();
  for (const e of pool) if (out.length < n && !usedP.has(e.p)) { out.push(e); usedP.add(e.p); }
  for (const e of pool) if (out.length < n && !out.includes(e)) out.push(e);
  return out.map((ex) => makeEntry(ex, 9, settings.goal));
}

export const MUSCLE_ORDER = ['Chest', 'Shoulders', 'Back', 'Legs', 'Glutes', 'Hamstrings', 'Quads', 'Back & Legs', 'Calves', 'Core', 'Biceps', 'Triceps', 'Conditioning'];

export function alternatives(exId, equipment = ALL_GEAR) {
  const ex = byId(exId);
  if (!ex) return [];
  return EXERCISES.filter((e) => e.p === ex.p && e.id !== exId && canUse(e, equipment));
}
