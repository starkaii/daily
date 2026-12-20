// All app data lives here and is saved to the phone (localStorage).
// Photos are bigger, so they go in IndexedDB instead (see photos.js).

const KEY = 'daily.v1';

const defaults = () => ({
  version: 1,
  profile: {
    name: '',
    units: 'imperial', // 'imperial' (lb, ft/in) or 'metric' (kg, cm)
    sex: 'male',
    age: null,
    heightCm: null,
    weightKg: null,
    activity: 1.55,
    goal: 'maintain', // old setting, replaced by goals.main
    calorieOverride: null,
    proteinOverride: null,
    // Where you want to get to. Calories, protein and workouts are built from this.
    goals: { main: null, targetKg: null, pace: 'steady', days: 5, minutes: 35, startKg: null, startDate: null },
    weights: [], // { date: 'YYYY-MM-DD', kg }
  },
  food: {
    log: {}, // { 'YYYY-MM-DD': [ { id, name, cal, protein, meal, servings } ] }
    saved: [], // your own foods: { id, name, cal, protein }
  },
  workouts: {
    // plan: { settings: { goal, equipment, minutes, restDays },
    //         week: { start: 'YYYY-MM-DD' (Monday), days: [ { type, exercises: [ { exId, sets, reps } ] } x7 ] } }
    plan: null,
    history: [], // finished workouts
    session: null, // workout in progress
  },
  wardrobe: {
    items: [], // { id, name, category, color, styles: [], hasPhoto, created }
    outfits: [], // { id, name, itemIds, created, worn: ['YYYY-MM-DD'] }
    today: null, // { date, itemIds }
  },
  todo: {
    // { id, text, created: 'YYYY-MM-DD', done: null | 'YYYY-MM-DD' }
    // Unchecked items stay on the list every day until you check them off.
    items: [],
  },
});

function merge(base, saved) {
  for (const k in saved) {
    const b = base[k], s = saved[k];
    if (s && typeof s === 'object' && !Array.isArray(s) && b && typeof b === 'object' && !Array.isArray(b)) {
      base[k] = merge(b, s);
    } else {
      base[k] = s;
    }
  }
  return base;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return merge(defaults(), JSON.parse(raw));
  } catch (e) { console.warn('Could not load data', e); }
  return defaults();
}

export let state = load();

let saveFailed = false;
export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveFailed = false;
  } catch (e) {
    if (!saveFailed) alert('Could not save your data. Your phone storage may be full.');
    saveFailed = true;
  }
}

export function replaceState(data) {
  state = merge(defaults(), data);
  save();
}

export function resetState() {
  state = defaults();
  save();
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function dateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function keyToDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key, n) {
  const d = keyToDate(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

// ---------- Unit helpers ----------
export const isMetric = () => state.profile.units === 'metric';
export const weightUnit = () => (isMetric() ? 'kg' : 'lb');
export const kgToDisplay = (kg) => (kg == null ? '' : isMetric() ? Math.round(kg * 10) / 10 : Math.round(kg * 2.20462));
export const displayToKg = (v) => (v === '' || v == null ? null : isMetric() ? Number(v) : Number(v) / 2.20462);

// ---------- Goals ----------
export const MAIN_GOALS = {
  lose: { label: 'Lose fat', emoji: '🔥', sub: 'Slim down, keep your muscle', weight: 'down', workout: 'fatloss', protein: 1.8 },
  muscle: { label: 'Build muscle', emoji: '💪', sub: 'Get bigger, add a little weight', weight: 'up', workout: 'muscle', protein: 1.8 },
  strength: { label: 'Get stronger', emoji: '🏋️', sub: 'Lift heavier', weight: 'same', workout: 'strength', protein: 1.6 },
  fit: { label: 'Get fit & healthy', emoji: '⚡', sub: 'More energy and stamina', weight: 'same', workout: 'general', protein: 1.4 },
  gain: { label: 'Gain weight', emoji: '📈', sub: 'Bulk up', weight: 'up', workout: 'muscle', protein: 1.6 },
  maintain: { label: 'Stay where I am', emoji: '⚖️', sub: 'Keep your weight steady', weight: 'same', workout: 'general', protein: 1.4 },
};
// How fast: pounds per week and the daily calorie change that gives it (3500 cal ≈ 1 lb).
export const PACES = {
  down: { slow: { lb: 0.5, cal: -250, label: 'Slow & easy' }, steady: { lb: 0.75, cal: -375, label: 'Steady' }, fast: { lb: 1, cal: -500, label: 'Faster' } },
  up: { slow: { lb: 0.25, cal: 125, label: 'Lean (less fat)' }, steady: { lb: 0.5, cal: 250, label: 'Steady' }, fast: { lb: 0.75, cal: 375, label: 'Faster' } },
};

export function mainGoal() {
  const p = state.profile;
  return p.goals.main || (p.goal === 'lose' ? 'lose' : p.goal === 'gain' ? 'gain' : 'maintain');
}

// Which way your weight needs to go, and how fast.
export function goalPace() {
  const g = state.profile.goals;
  const info = MAIN_GOALS[mainGoal()];
  let dir = info.weight;
  const now = state.profile.weightKg, target = g.targetKg;
  if (dir !== 'same' && now && target) {
    if (dir === 'down' && now <= target + 0.3) dir = 'same'; // goal reached
    if (dir === 'up' && now >= target - 0.3) dir = 'same';
  }
  if (dir === 'same') return { dir, lb: 0, cal: mainGoal() === 'strength' ? 100 : 0 };
  return { dir, ...PACES[dir][g.pace || 'steady'] };
}

// Calories that keep you the same, before the goal changes it.
export function maintenanceCalories() {
  const p = state.profile;
  if (!p.age || !p.heightCm || !p.weightKg) return null;
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'female' ? -161 : 5);
  return Math.round(bmr * p.activity);
}

export function estimatedCalories() {
  const m = maintenanceCalories();
  if (!m) return null;
  const floor = state.profile.sex === 'female' ? 1400 : 1600;
  return Math.max(floor, Math.round((m + goalPace().cal) / 50) * 50);
}

export function calorieGoal() {
  return state.profile.calorieOverride || estimatedCalories() || 2000;
}

export function proteinGoal() {
  const p = state.profile;
  if (p.proteinOverride) return p.proteinOverride;
  if (p.weightKg) return Math.round((p.weightKg * MAIN_GOALS[mainGoal()].protein) / 5) * 5;
  return 100;
}

// When you'll reach your target weight at this pace.
export function goalETA() {
  const p = state.profile, pace = goalPace();
  if (!p.goals.targetKg || !p.weightKg || pace.dir === 'same' || !pace.lb) return null;
  const lbLeft = Math.abs(p.weightKg - p.goals.targetKg) * 2.20462;
  const weeks = Math.max(1, Math.ceil(lbLeft / pace.lb - 0.05));
  const d = new Date();
  d.setDate(d.getDate() + weeks * 7);
  return { weeks, date: d };
}

// Log today's weight (also becomes your current weight).
export function logWeight(kg) {
  const p = state.profile;
  const today = dateKey();
  p.weights = p.weights.filter((w) => w.date !== today);
  p.weights.push({ date: today, kg });
  p.weights.sort((a, b) => (a.date < b.date ? -1 : 1));
  p.weightKg = kg;
  if (!p.goals.startKg) { p.goals.startKg = kg; p.goals.startDate = today; }
  save();
}

export function dayTotals(key) {
  const items = state.food.log[key] || [];
  let cal = 0, protein = 0;
  for (const it of items) {
    cal += it.cal * it.servings;
    protein += (it.protein || 0) * it.servings;
  }
  return { cal: Math.round(cal), protein: Math.round(protein) };
}
