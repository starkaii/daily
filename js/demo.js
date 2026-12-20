// Animated exercise demos.
// Each animation is a list of poses (keyframes); the body moves smoothly between them.
// Joints: H head, N neck/shoulders, P hips, E elbow, W wrist, K knee, F foot. 1 = near side, 2 = far side.
// The working muscles light up, and the big view shows step-by-step captions.

const S = { H: [60, 18], N: [60, 28], P: [60, 55], E1: [61, 41], W1: [62, 54], K1: [61, 73], F1: [61, 91] };
const FRONT = { H: [60, 18], N: [60, 28], P: [60, 55], E1: [54, 41], W1: [52, 54], E2: [66, 41], W2: [68, 54], K1: [56, 73], F1: [55, 91], K2: [64, 73], F2: [65, 91] };
const HINGE_DOWN = { H: [82, 35], N: [75, 40], P: [52, 57], E1: [75, 53], W1: [75, 66], K1: [57, 74], F1: [58, 91] };
const PUSH_UP = { F1: [20, 90], K1: [36, 84], P: [54, 77], N: [80, 66], H: [88, 62], E1: [80, 78], W1: [80, 90] };
const LYING = { H: [88, 85], N: [80, 87], P: [52, 88], E1: [66, 89], W1: [54, 90], K1: [34, 88], F1: [16, 89] };
const ON_BENCH = { H: [86, 73], N: [78, 76], P: [50, 77], K1: [32, 77], F1: [30, 91] };
const PRONE = { H: [88, 85], N: [80, 87], P: [52, 88], E1: [92, 88], W1: [104, 88], K1: [34, 88], F1: [16, 89] };
const DEADBUG = { H: [88, 85], N: [80, 87], P: [52, 88], E1: [80, 75], W1: [80, 62], E2: [80, 75], W2: [80, 62], K1: [52, 70], F1: [34, 70], K2: [52, 70], F2: [34, 70] };
const up = (pose, dy) => Object.fromEntries(Object.entries(pose).map(([k, [x, y]]) => [k, [x, y - dy]]));
const SQUAT_LEGS = { H: [61, 33], N: [58, 41], P: [46, 66], K1: [66, 70], F1: [61, 91] };
const SQUAT_STEPS = ['Sit your hips back and down, chest up', 'Drive up through your heels · breathe out'];

// flip: lying face-up (so toes and face point up). steps: what to do in each move.
const ANIMS = {
  squat: { frames: [{ ...S, E1: [73, 29], W1: [86, 29] }, { ...SQUAT_LEGS, E1: [71, 42], W1: [84, 42] }], steps: SQUAT_STEPS },
  goblet: { frames: [{ ...S, E1: [65, 40], W1: [68, 31] }, { ...SQUAT_LEGS, E1: [64, 53], W1: [68, 44] }], both: true, steps: SQUAT_STEPS },
  backsquat: { frames: [{ ...S, E1: [54, 36], W1: [58, 26] }, { ...SQUAT_LEGS, E1: [51, 49], W1: [55, 38] }], steps: SQUAT_STEPS },
  lunge: {
    frames: [{ ...S, K2: [59, 73], F2: [59, 91] },
      { H: [60, 27], N: [60, 36], P: [60, 62], E1: [61, 49], W1: [62, 62], K1: [74, 74], F1: [76, 91], K2: [54, 79], F2: [38, 90] }],
    steps: ['Step out and drop your back knee toward the floor', 'Push through your front heel to stand · breathe out'],
  },
  hinge: { frames: [S, HINGE_DOWN], steps: ['Push your hips back, back stays flat', 'Squeeze your glutes to stand tall · breathe out'] },
  row: { frames: [{ ...HINGE_DOWN, E2: [75, 53], W2: [75, 66] }, { ...HINGE_DOWN, E1: [63, 46], W1: [70, 55], E2: [75, 53], W2: [75, 66] }], steps: ['Pull your elbow back to your hip · breathe out', 'Lower slowly until your arm is straight'] },
  bridge: {
    frames: [{ H: [22, 84], N: [30, 87], P: [56, 88], E1: [43, 89], W1: [55, 90], K1: [70, 72], F1: [80, 91] },
      { H: [22, 84], N: [30, 87], P: [56, 74], E1: [43, 89], W1: [55, 90], K1: [73, 70], F1: [80, 91] }],
    steps: ['Push your hips up and squeeze your glutes · breathe out', 'Lower your hips slowly'],
  },
  pushup: { frames: [PUSH_UP, { F1: [20, 90], K1: [37, 87], P: [54, 85], N: [80, 80], H: [88, 77], E1: [70, 77], W1: [80, 90] }], steps: ['Lower your chest to the floor, body straight', 'Push the floor away · breathe out'] },
  pike: {
    frames: [{ F1: [30, 91], K1: [40, 75], P: [50, 58], N: [72, 72], H: [78, 78], E1: [76, 82], W1: [80, 91] },
      { F1: [30, 91], K1: [40, 77], P: [50, 62], N: [72, 80], H: [77, 87], E1: [66, 80], W1: [80, 91] }],
    steps: ['Bend your elbows, head toward the floor', 'Push back up · breathe out'],
  },
  bench: { frames: [{ ...ON_BENCH, E1: [78, 64], W1: [78, 51] }, { ...ON_BENCH, E1: [70, 82], W1: [77, 66] }], props: 'bench', flip: true, steps: ['Lower the weight to your chest, slowly', 'Press straight up · breathe out'] },
  pullover: { frames: [{ ...ON_BENCH, E1: [79, 64], W1: [80, 52] }, { ...ON_BENCH, E1: [90, 70], W1: [103, 68] }], props: 'bench', flip: true, steps: ['Lower the weight back behind your head', 'Pull it back over your chest · breathe out'] },
  ohp: { frames: [{ ...S, E1: [66, 39], W1: [66, 28] }, { ...S, E1: [62, 15], W1: [63, 3] }], steps: ['Press straight overhead · breathe out', 'Lower back to your shoulders'] },
  curl: { frames: [{ ...S, E1: [61, 41], W1: [63, 54] }, { ...S, E1: [61, 41], W1: [71, 31] }], steps: ['Curl up, elbows stay still · breathe out', 'Lower slowly all the way down'] },
  triext: { frames: [{ ...S, E1: [61, 15], W1: [62, 2] }, { ...S, E1: [61, 15], W1: [53, 24] }], steps: ['Lower the weight behind your head', 'Straighten your arms · breathe out'] },
  lateral: { frames: [FRONT, { ...FRONT, E1: [47, 29], W1: [35, 28], E2: [73, 29], W2: [85, 28] }], front: true, steps: ['Raise your arms out to shoulder height · breathe out', 'Lower slowly'] },
  jacks: {
    frames: [{ ...FRONT, E1: [56, 41], W1: [55, 54], E2: [64, 41], W2: [65, 54], K1: [58, 73], F1: [58, 91], K2: [62, 73], F2: [62, 91] },
      { ...FRONT, E1: [50, 17], W1: [46, 5], E2: [70, 17], W2: [74, 5], K1: [52, 73], F1: [46, 91], K2: [68, 73], F2: [74, 91] }],
    front: true, speed: 0.5, steps: ['Jump feet out, arms up', 'Jump back together'],
  },
  pullup: {
    frames: [{ H: [60, 28], N: [60, 36], P: [60, 62], E1: [57, 23], W1: [55, 9], E2: [63, 23], W2: [65, 9], K1: [61, 79], F1: [60, 96], K2: [59, 79], F2: [60, 96] },
      { H: [60, 14], N: [60, 22], P: [60, 48], E1: [50, 22], W1: [55, 9], E2: [70, 22], W2: [65, 9], K1: [61, 65], F1: [60, 82], K2: [59, 65], F2: [60, 82] }],
    front: true, props: 'bar', noGround: true, steps: ['Pull your chin over the bar · breathe out', 'Lower all the way down, slowly'],
  },
  dip: {
    frames: [{ H: [55, 30], N: [53, 39], P: [56, 66], E1: [50, 52], W1: [46, 66], K1: [73, 72], F1: [90, 90] },
      { H: [55, 41], N: [53, 50], P: [56, 77], E1: [42, 56], W1: [46, 66], K1: [73, 77], F1: [90, 90] }],
    props: 'dipbench', steps: ['Bend your elbows to lower', 'Push back up · breathe out'],
  },
  plank: { frames: [{ F1: [20, 90], K1: [36, 85], P: [52, 80], N: [78, 72], H: [86, 69], E1: [78, 90], W1: [90, 90] }, { F1: [20, 90], K1: [36, 84], P: [52, 78], N: [78, 72], H: [86, 69], E1: [78, 90], W1: [90, 90] }], speed: 2, steps: ['Hold still. Squeeze your abs and glutes', 'Keep breathing, body in a straight line'] },
  legraise: { frames: [LYING, { ...LYING, K1: [44, 72], F1: [36, 55] }], flip: true, steps: ['Lift your legs up, lower back flat · breathe out', 'Lower slowly, don\'t touch the floor'] },
  crunch: {
    frames: [{ ...LYING, E1: [72, 82], W1: [78, 80], K1: [40, 72], F1: [30, 89] },
      { ...LYING, H: [83, 72], N: [77, 79], E1: [70, 76], W1: [76, 72], K1: [40, 72], F1: [30, 89] }],
    flip: true, steps: ['Curl your shoulders up · breathe out', 'Lower back down slowly'],
  },
  deadbug: {
    frames: [DEADBUG, { ...DEADBUG, K1: [35, 84], F1: [17, 82], E2: [92, 84], W2: [104, 82] }, DEADBUG, { ...DEADBUG, K2: [35, 84], F2: [17, 82], E1: [92, 84], W1: [104, 82] }],
    flip: true, steps: ['Stretch out one arm and the opposite leg', 'Bring them back in', 'Now the other side', 'Bring them back in'],
  },
  twist: {
    frames: [{ H: [66, 52], N: [62, 60], P: [50, 86], K1: [66, 74], F1: [82, 84], E1: [70, 68], W1: [78, 66] },
      { H: [64, 52], N: [62, 60], P: [50, 86], K1: [66, 74], F1: [82, 84], E1: [56, 70], W1: [62, 76] }],
    both: true, steps: ['Twist to one side', 'Twist to the other side'],
  },
  calf: { frames: [S, { ...up(S, 5), F1: [63, 91] }], speed: 0.7, steps: ['Rise up onto your toes · breathe out', 'Lower your heels slowly'] },
  superman: { frames: [PRONE, { ...PRONE, H: [89, 80], N: [80, 84], E1: [92, 80], W1: [103, 74], K1: [34, 85], F1: [17, 80] }], steps: ['Lift your arms, chest and legs · breathe out', 'Lower slowly'] },
  legcurl: { frames: [{ ...PRONE, E1: [88, 90], W1: [98, 90] }, { ...PRONE, E1: [88, 90], W1: [98, 90], F1: [40, 70] }], steps: ['Curl your heels toward your butt · breathe out', 'Lower slowly'] },
  legext: { frames: [{ H: [50, 34], N: [50, 43], P: [50, 70], E1: [54, 56], W1: [58, 68], K1: [68, 70], F1: [70, 90] }, { H: [50, 34], N: [50, 43], P: [50, 70], E1: [54, 56], W1: [58, 68], K1: [68, 70], F1: [87, 64] }], steps: ['Straighten your legs · breathe out', 'Lower slowly'] },
  seatedrow: {
    frames: [{ H: [48, 43], N: [47, 52], P: [45, 80], K1: [62, 74], F1: [80, 82], E1: [60, 53], W1: [73, 54] },
      { H: [47, 43], N: [46, 52], P: [45, 80], K1: [62, 74], F1: [80, 82], E1: [35, 58], W1: [47, 60] }],
    steps: ['Pull the handle to your stomach · breathe out', 'Let your arms stretch forward slowly'],
  },
  swing: { frames: [{ H: [80, 36], N: [74, 41], P: [52, 57], E1: [70, 54], W1: [62, 64], K1: [60, 73], F1: [58, 91] }, { ...S, E1: [73, 30], W1: [86, 31] }], both: true, steps: ['Snap your hips forward to swing it up · breathe out', 'Hinge and let it swing back between your legs'] },
  burpee: {
    frames: [S,
      { H: [70, 52], N: [64, 58], P: [46, 76], E1: [70, 70], W1: [74, 88], K1: [62, 70], F1: [60, 91] },
      PUSH_UP,
      { H: [70, 52], N: [64, 58], P: [46, 76], E1: [70, 70], W1: [74, 88], K1: [62, 70], F1: [60, 91] },
      { ...up(S, 7), E1: [61, 9], W1: [62, 0] }],
    speed: 0.6, steps: ['Squat down, hands on the floor', 'Jump your feet back to a plank', 'Jump your feet back in', 'Jump up, arms overhead', 'Land softly'],
  },
  mtn: { frames: [{ ...PUSH_UP, K1: [70, 82], F1: [56, 90] }, { ...PUSH_UP, K2: [70, 82], F2: [56, 90] }], speed: 0.4, steps: ['Drive one knee to your chest', 'Switch legs, fast'] },
  bike: {
    frames: [{ H: [68, 28], N: [64, 36], P: [46, 56], E1: [74, 44], W1: [84, 50], K1: [62, 48], F1: [62, 66], K2: [58, 66], F2: [50, 84] },
      { H: [68, 28], N: [64, 36], P: [46, 56], E1: [74, 44], W1: [84, 50], K1: [58, 66], F1: [50, 84], K2: [62, 48], F2: [62, 66] }],
    speed: 0.45, props: 'bike', steps: ['Push the pedals hard', 'Keep a fast rhythm'],
  },
};

const JOINTS = ['H', 'N', 'P', 'E1', 'W1', 'E2', 'W2', 'K1', 'F1', 'K2', 'F2'];

function complete(pose, front) {
  const p = { ...pose };
  const off = front ? 0 : -2;
  for (const [far, near] of [['E2', 'E1'], ['W2', 'W1'], ['K2', 'K1'], ['F2', 'F1']]) {
    if (!p[far]) p[far] = [p[near][0] + off, p[near][1]];
  }
  return p;
}

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
};

const PROPS = {
  bench: () => [el('rect', { x: 28, y: 79, width: 64, height: 5, rx: 2.5, class: 'prop' }), el('rect', { x: 34, y: 84, width: 3, height: 8, class: 'prop' }), el('rect', { x: 84, y: 84, width: 3, height: 8, class: 'prop' })],
  dipbench: () => [el('rect', { x: 26, y: 65, width: 24, height: 5, rx: 2.5, class: 'prop' }), el('rect', { x: 31, y: 70, width: 3, height: 22, class: 'prop' }), el('rect', { x: 43, y: 70, width: 3, height: 22, class: 'prop' })],
  bar: () => [el('rect', { x: 32, y: 6, width: 56, height: 3, rx: 1.5, class: 'prop' }), el('rect', { x: 32, y: 0, width: 3, height: 8, class: 'prop' }), el('rect', { x: 85, y: 0, width: 3, height: 8, class: 'prop' })],
  bike: () => [el('line', { x1: 40, y1: 58, x2: 52, y2: 58, class: 'prop-line' }), el('line', { x1: 46, y1: 58, x2: 56, y2: 75, class: 'prop-line' }), el('line', { x1: 56, y1: 78, x2: 86, y2: 50, class: 'prop-line' }), el('line', { x1: 82, y1: 50, x2: 90, y2: 48, class: 'prop-line' }), el('circle', { cx: 56, cy: 75, r: 10, class: 'prop-ring' })],
};

// ---------- Which muscles light up ----------
// main = working hardest (bright), help = helping (lighter)
const MUSCLES = {
  Chest: ['chest'], Shoulders: ['delt'], Back: ['back'], Legs: ['quads', 'glutes'], Glutes: ['glutes', 'hams'],
  Hamstrings: ['hams', 'glutes'], Quads: ['quads'], 'Back & Legs': ['back', 'glutes', 'hams'], Calves: ['calves'],
  Core: ['abs'], Biceps: ['biceps'], Triceps: ['triceps'], Conditioning: ['quads', 'abs', 'calves', 'delt'],
};
const HELPERS = {
  pushH: ['triceps', 'delt'], pushV: ['triceps'], pullH: ['biceps', 'delt'], pullV: ['biceps'], squat: ['glutes', 'abs'],
  hinge: ['back'], lunge: ['glutes'], tri: ['chest'], bi: [], core: [], calf: [], delt: [], cardio: [],
};
export const MUSCLE_NAMES = {
  chest: 'Chest', delt: 'Shoulders', back: 'Back', quads: 'Quads (front of thighs)', glutes: 'Glutes', hams: 'Hamstrings (back of thighs)',
  calves: 'Calves', abs: 'Abs', biceps: 'Biceps', triceps: 'Triceps',
};
export function musclesFor(m, p) {
  const main = MUSCLES[m] || [];
  const help = (HELPERS[p] || []).filter((x) => !main.includes(x));
  return { main, help };
}

// ---------- Drawing helpers ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const norm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const add = (a, v, s = 1) => [a[0] + v[0] * s, a[1] + v[1] * s];
const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const front90 = (v, flip) => (flip ? [-v[1], v[0]] : [v[1], -v[0]]); // the "front" side of a body part
const setLine = (e, a, b) => { e.setAttribute('x1', a[0].toFixed(1)); e.setAttribute('y1', a[1].toFixed(1)); e.setAttribute('x2', b[0].toFixed(1)); e.setAttribute('y2', b[1].toFixed(1)); };
const setCircle = (e, c) => { e.setAttribute('cx', c[0].toFixed(1)); e.setAttribute('cy', c[1].toFixed(1)); };
const pts = (...ps) => ps.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

// One body (used for the moving figure).
function makeBody(svg, spec, weight, hot) {
  const flip = !!spec.flip;
  const front = !!spec.front;
  const lvl = (name) => (hot.main.includes(name) ? 'hot' : hot.help.includes(name) ? 'warm' : null);
  const line = (cls, w) => el('line', { class: cls, 'stroke-width': w });
  const strip = (name, w) => { const c = lvl(name); return c ? line('mus ' + c, w) : null; };

  const side = (n) => {
    const g = el('g', { class: n === 2 && !front ? 'far' : '' });
    const s = {
      g,
      thigh: line('seg', 7.4), shin: line('seg', 5.6), foot: line('seg', 3.6),
      upper: line('seg', 5.2), fore: line('seg', 4.3), hand: el('circle', { r: 2.5, class: 'skin' }),
      quads: strip('quads', 3.6), hams: strip('hams', 3.4), calves: strip('calves', 3),
      biceps: strip('biceps', 2.8), triceps: strip('triceps', 2.8),
      delt: lvl('delt') ? el('circle', { r: 3.6, class: 'mus-fill ' + lvl('delt') }) : el('circle', { r: 3.2, class: 'skin' }),
      plate: weight ? el('circle', { r: 4.4, class: 'weight' }) : null,
      hole: weight ? el('circle', { r: 1.3, class: 'weight-hole' }) : null,
    };
    s.legG = el('g'); s.armG = el('g');
    s.legG.append(...[s.thigh, s.quads, s.hams, s.shin, s.calves, s.foot].filter(Boolean));
    s.armG.append(...[s.upper, s.biceps, s.triceps, s.fore, s.delt, s.hand].filter(Boolean));
    if (s.plate && (n === 1 || front || spec.both)) s.armG.append(s.plate, s.hole);
    return s;
  };
  const near = side(1), far = side(2);
  far.g.append(far.legG, far.armG);

  // Torso
  const torsoG = el('g');
  const neck = line('seg', 4.2);
  const chestSeg = line('seg', front ? 0.1 : 11.5);
  const bellySeg = line('seg', front ? 0.1 : 9.5);
  const frontChest = el('polygon', { class: 'skin-fill' });
  const frontBelly = el('polygon', { class: 'skin-fill' });
  const chest = lvl('chest') ? line('mus ' + lvl('chest'), 4.4) : null;
  const back = lvl('back') ? line('mus ' + lvl('back'), 4.2) : null;
  const abs = lvl('abs') ? line('mus ' + lvl('abs'), 3.8) : null;
  const glutes = lvl('glutes') ? el('circle', { r: 4.6, class: 'mus-fill ' + lvl('glutes') }) : el('circle', { r: 4.8, class: 'skin' });
  torsoG.append(neck);
  if (front) torsoG.append(frontChest, frontBelly); else torsoG.append(chestSeg, bellySeg);
  torsoG.append(...[glutes, chest, back, abs].filter(Boolean));
  const head = el('circle', { r: 6.3, class: 'skin' });
  const nose = front ? null : el('circle', { r: 1.6, class: 'skin' });
  const eye = front ? null : el('circle', { r: 0.9, class: 'eye' });

  svg.append(far.g, near.legG, torsoG, head, ...[nose, eye].filter(Boolean), near.armG);

  const placeSide = (s, p, n, SH, HP) => {
    const E = p['E' + n], W = p['W' + n], K = p['K' + n], F = p['F' + n];
    setLine(s.thigh, HP, K); setLine(s.shin, K, F);
    const shin = norm(sub(F, K));
    const toe = front ? [n === 1 ? -0.6 : 0.6, 0.2] : front90(shin, flip);
    setLine(s.foot, add(F, toe, -0.8), add(F, toe, 4.6));
    setLine(s.upper, SH, E); setLine(s.fore, E, W);
    setCircle(s.hand, W); setCircle(s.delt, add(SH, norm(sub(E, SH)), 1.6));
    const th = norm(sub(K, HP)), tf = front ? [0, 0] : front90(th, flip);
    if (s.quads) setLine(s.quads, add(lerp(HP, K, 0.2), tf, 1.8), add(lerp(HP, K, 0.88), tf, 1.6));
    if (s.hams) setLine(s.hams, add(lerp(HP, K, 0.15), tf, -1.9), add(lerp(HP, K, 0.85), tf, -1.7));
    const sf = front ? [0, 0] : front90(shin, flip);
    if (s.calves) setLine(s.calves, add(lerp(K, F, 0.15), sf, -1.4), add(lerp(K, F, 0.6), sf, -1.4));
    const ua = norm(sub(E, SH)), uf = front ? [0, 0] : front90(ua, flip);
    if (s.biceps) setLine(s.biceps, add(lerp(SH, E, 0.3), uf, 1.3), add(lerp(SH, E, 0.85), uf, 1.3));
    if (s.triceps) setLine(s.triceps, add(lerp(SH, E, 0.3), uf, -1.3), add(lerp(SH, E, 0.85), uf, -1.3));
    if (s.plate) { setCircle(s.plate, W); setCircle(s.hole, W); }
  };

  return (p) => {
    const tv = norm(sub(p.P, p.N));
    const f = front90(tv, flip);
    const mid = lerp(p.N, p.P, 0.5);
    let SH1 = p.N, SH2 = p.N, HP1 = p.P, HP2 = p.P;
    if (front) {
      SH1 = [p.N[0] - 6, p.N[1] + 1.5]; SH2 = [p.N[0] + 6, p.N[1] + 1.5];
      HP1 = [p.P[0] - 3.8, p.P[1]]; HP2 = [p.P[0] + 3.8, p.P[1]];
      frontChest.setAttribute('points', pts([p.N[0] - 7.5, p.N[1]], [p.N[0] + 7.5, p.N[1]], [mid[0] + 5.6, mid[1]], [mid[0] - 5.6, mid[1]]));
      frontBelly.setAttribute('points', pts([mid[0] - 5.6, mid[1] - 0.5], [mid[0] + 5.6, mid[1] - 0.5], [p.P[0] + 6, p.P[1] + 1.5], [p.P[0] - 6, p.P[1] + 1.5]));
      if (chest) setLine(chest, [p.N[0] - 3.4, p.N[1] + 4.5], [p.N[0] + 3.4, p.N[1] + 4.5]);
      if (back) { back.setAttribute('stroke-width', 3); setLine(back, [p.N[0] - 5.5, p.N[1] + 4], [mid[0] - 4.4, mid[1] + 2]); }
      if (abs) setLine(abs, [mid[0], mid[1] - 1], [p.P[0], p.P[1] - 4]);
    } else {
      setLine(chestSeg, add(p.N, tv, 1.5), mid);
      setLine(bellySeg, mid, add(p.P, tv, -1));
      if (chest) setLine(chest, add(add(p.N, tv, 3), f, 3.4), add(lerp(p.N, p.P, 0.42), f, 3.2));
      if (back) setLine(back, add(add(p.N, tv, 2.5), f, -3.6), add(lerp(p.N, p.P, 0.62), f, -3));
      if (abs) setLine(abs, add(lerp(p.N, p.P, 0.5), f, 2.6), add(lerp(p.N, p.P, 0.9), f, 2.3));
    }
    setCircle(glutes, front ? p.P : add(p.P, f, -1.6));
    const hv = norm(sub(p.H, p.N));
    setLine(neck, p.N, lerp(p.N, p.H, 0.55));
    setCircle(head, p.H);
    if (nose) {
      const hf = front90(hv.map((x) => -x), flip); // face points the same way as the chest
      setCircle(nose, add(p.H, hf, 5.6));
      setCircle(eye, add(add(p.H, hf, 3), hv, 1.4));
    }
    placeSide(far, p, 2, SH2, HP2);
    placeSide(near, p, 1, SH1, HP1);
  };
}

// Faint outline of a pose (shows the full range of motion).
function ghost(svg, pose, front) {
  const g = el('g', { class: 'ghost' });
  const pl = (...ps) => el('polyline', { points: pts(...ps) });
  g.append(pl(pose.N, pose.P), pl(pose.N, pose.E1, pose.W1), pl(pose.P, pose.K1, pose.F1), el('circle', { cx: pose.H[0], cy: pose.H[1], r: 6 }));
  if (front) g.append(pl(pose.N, pose.E2, pose.W2), pl(pose.P, pose.K2, pose.F2));
  svg.append(g);
}

// ---------- Engine ----------
const live = new Set();
let rafId = null;
function loop(now) {
  for (const d of live) {
    if (!d.svg.isConnected) { if (d.seen || now - d.born > 3000) live.delete(d); continue; }
    d.seen = true;
    try { d.draw(now); } catch (e) { live.delete(d); }
  }
  rafId = live.size ? requestAnimationFrame(loop) : null;
}

// demo(anim, weight, size, { muscle, pattern, ghosts })
export function demo(animKey, weight, size = 120, opts = {}) {
  const spec = ANIMS[animKey] || ANIMS.squat;
  const frames = spec.frames.map((f) => complete(f, spec.front));
  const move = 900 * (spec.speed || 1);
  const hold = 220 * (spec.speed || 1);
  const seg = move + hold;
  const total = seg * frames.length;
  const hot = musclesFor(opts.muscle, opts.pattern);

  const svg = el('svg', { viewBox: '0 0 120 100', width: size, height: Math.round(size * 0.84), class: 'demo-fig', role: 'img', 'aria-label': 'Exercise demonstration' });
  if (!spec.noGround) {
    svg.append(el('line', { x1: 6, y1: 93, x2: 114, y2: 93, class: 'ground' }));
    if (size >= 120) svg.append(el('ellipse', { cx: 60, cy: 93.5, rx: 30, ry: 2.2, class: 'shadow' }));
  }
  if (spec.props) svg.append(...PROPS[spec.props]());
  if (opts.ghosts) frames.forEach((f) => ghost(svg, f, spec.front));
  const place = makeBody(svg, spec, weight, hot);

  const d = {
    svg, born: performance.now(), t: Math.random() * 300, last: null, rate: 1, paused: false, phase: -1, onPhase: null,
    draw(now) {
      if (d.last != null && !d.paused) d.t += (now - d.last) * d.rate;
      d.last = now;
      const t = ((d.t % total) + total) % total;
      const i = Math.floor(t / seg);
      const local = t - i * seg;
      const k = local < hold ? 0 : ease((local - hold) / move);
      const a = frames[i], b = frames[(i + 1) % frames.length];
      const p = {};
      for (const j of JOINTS) p[j] = [a[j][0] + (b[j][0] - a[j][0]) * k, a[j][1] + (b[j][1] - a[j][1]) * k];
      place(p);
      if (i !== d.phase) { d.phase = i; d.onPhase?.(i); }
    },
  };
  d.draw(performance.now());
  live.add(d);
  if (!rafId) rafId = requestAnimationFrame(loop);
  svg._demo = d;
  return svg;
}

// Big demo with step-by-step captions, muscle key, pause and slow motion.
export function demoCard(ex, opts = {}) {
  const spec = ANIMS[ex.a] || ANIMS.squat;
  const steps = opts.steps || spec.steps || [];
  const svg = demo(ex.a, ex.w, opts.size || 240, { muscle: ex.m, pattern: ex.p, ghosts: true });
  const d = svg._demo;
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  const num = h('span', 'demo-step-num');
  const text = h('span', 'demo-step-text');
  const caption = h('div', 'demo-caption'); caption.append(num, text);
  const dots = h('div', 'demo-dots');
  const dotEls = steps.map(() => { const s = h('span'); dots.append(s); return s; });
  d.onPhase = (i) => {
    if (!steps.length) return;
    const n = i % steps.length;
    num.textContent = `${n + 1}`;
    text.textContent = steps[n];
    dotEls.forEach((s, j) => s.classList.toggle('on', j === n));
  };
  d.onPhase(d.phase);

  const pauseBtn = h('button', 'demo-ctl'); pauseBtn.type = 'button';
  const slowBtn = h('button', 'demo-ctl'); slowBtn.type = 'button';
  const paint = () => {
    pauseBtn.textContent = d.paused ? '▶ Play' : '⏸ Pause';
    slowBtn.textContent = d.rate < 1 ? '🐇 Normal speed' : '🐢 Slow motion';
    slowBtn.classList.toggle('on', d.rate < 1);
  };
  pauseBtn.onclick = () => { d.paused = !d.paused; paint(); };
  slowBtn.onclick = () => { d.rate = d.rate < 1 ? 1 : 0.4; paint(); };
  paint();
  const ctls = h('div', 'demo-ctls'); ctls.append(pauseBtn, slowBtn);

  const { main, help } = musclesFor(ex.m, ex.p);
  const key = h('div', 'muscle-key');
  if (main.length) {
    const a = h('span', 'mk'); a.append(h('i', 'mk-dot hot'), document.createTextNode(main.map((m) => MUSCLE_NAMES[m]).join(', ')));
    key.append(a);
  }
  if (help.length) {
    const b = h('span', 'mk'); b.append(h('i', 'mk-dot warm'), document.createTextNode('Helping: ' + help.map((m) => MUSCLE_NAMES[m]).join(', ')));
    key.append(b);
  }

  const stage = h('div', 'demo-stage'); stage.append(svg);
  const wrap = h('div', 'demo-card');
  wrap.append(stage, ctls);
  if (steps.length) wrap.append(caption, dots);
  wrap.append(key);
  return wrap;
}

// ---------- Beeps (for timers) ----------
let audio;
export function unlockAudio() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch (e) { /* no sound available */ }
}
export function beep(times = 1, freq = 880) {
  if (!audio) return;
  const t0 = audio.currentTime;
  for (let i = 0; i < times; i++) {
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = freq;
    o.connect(g); g.connect(audio.destination);
    const t = t0 + i * 0.28;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.start(t); o.stop(t + 0.2);
  }
}
