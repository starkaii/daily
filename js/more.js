// More tab: your details, calorie goal, backups and install help.
import { state, save, replaceState, resetState, estimatedCalories, calorieGoal, proteinGoal, isMetric, kgToDisplay, displayToKg, weightUnit, dateKey,
  MAIN_GOALS, PACES, mainGoal, goalPace, goalETA, maintenanceCalories, logWeight } from './store.js';
import { clearPhotos, getPhoto, putPhoto, blobToDataURL, dataURLToBlob } from './photos.js';
import { app, h, icon, pageHead, chips, toast, field, sheet, prettyDate } from './ui.js';
import { applyGoalsToWorkouts } from './workouts.js';
import { proofPhotoIds } from './todo.js';
import { GOALS as WORKOUT_GOALS } from './exercises.js';

// ---------- Goals ----------
const fmtW = (kg) => `${kgToDisplay(kg)} ${weightUnit()}`;
const paceText = (lb) => (isMetric() ? `${Math.round(lb * 0.4536 * 100) / 100} kg` : `${lb} lb`);
const etaText = (eta) => `about ${eta.weeks} week${eta.weeks === 1 ? '' : 's'} (around ${eta.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })})`;

// Works out the plan for goals you haven't saved yet (for the preview).
function previewWith(g) {
  const saved = state.profile.goals;
  state.profile.goals = g;
  try { return { cal: estimatedCalories(), protein: proteinGoal(), pace: goalPace(), eta: goalETA() }; } finally { state.profile.goals = saved; }
}

export function editGoals() {
  const g = { ...state.profile.goals, main: mainGoal() };
  const p = state.profile;
  sheet('Your goal', (close, refill) => {
    const info = MAIN_GOALS[g.main];
    const changesWeight = info.weight !== 'same';
    const pv = previewWith(g);
    const target = h('input', {
      class: 'input', type: 'number', inputmode: 'decimal', placeholder: info.weight === 'down' ? 'e.g. 150' : 'e.g. 170',
      value: kgToDisplay(g.targetKg), onchange: (e) => { g.targetKg = displayToKg(e.target.value); refill(); },
    });
    let problem = null;
    if (changesWeight && g.targetKg && p.weightKg) {
      if (info.weight === 'down' && g.targetKg >= p.weightKg) problem = 'Your goal weight is above your current weight. Pick a lower number, or choose a different goal.';
      if (info.weight === 'up' && g.targetKg <= p.weightKg) problem = 'Your goal weight is below your current weight. Pick a higher number, or choose a different goal.';
    }
    return [
      h('div', { class: 'field-label' }, 'What do you want?'),
      h('div', { class: 'goal-opts' }, Object.entries(MAIN_GOALS).map(([k, x]) => h('button', {
        class: 'goal-opt' + (g.main === k ? ' on' : ''), type: 'button', onclick: () => { g.main = k; refill(); },
      }, h('span', { class: 'goal-emoji' }, x.emoji), h('span', {}, h('b', {}, x.label), h('span', { class: 'small muted' }, x.sub))))),

      changesWeight && field(`Goal weight (${weightUnit()})`, target, p.weightKg ? `You're at ${fmtW(p.weightKg)} now.` : 'Add your current weight under "About you" too.'),
      problem && h('div', { class: 'scan-result bad' }, problem),
      changesWeight && field('How fast?', h('div', { class: 'pace-opts' }, Object.entries(PACES[info.weight]).map(([k, x]) => h('button', {
        class: 'pace-opt' + ((g.pace || 'steady') === k ? ' on' : ''), type: 'button', onclick: () => { g.pace = k; refill(); },
      }, h('b', {}, x.label), h('span', {}, `${paceText(x.lb)} / week`))))),

      field('Workouts per week', chips([[3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7']], g.days, (v) => { g.days = v; refill(); })),
      field('Minutes per workout', chips([[30, '30'], [35, '35'], [40, '40']], g.minutes, (v) => { g.minutes = v; refill(); })),

      h('div', { class: 'goal-preview' },
        h('div', { class: 'eyebrow' }, 'Your plan'),
        pv.cal
          ? h('div', {}, h('b', {}, `${pv.cal.toLocaleString()} calories`), ` and `, h('b', {}, `${pv.protein}g protein`), ' a day')
          : h('div', { class: 'small' }, 'Fill in your age, weight and height under "About you" to get your calories.'),
        h('div', { class: 'small' }, `${g.days} workouts a week, ${g.minutes} min each, set up to ${WORKOUT_GOALS[info.workout].label.toLowerCase()}.`),
        pv.eta && !problem && h('div', { class: 'small' }, `Reach ${fmtW(g.targetKg)} in ${etaText(pv.eta)}.`)),

      h('button', {
        class: 'btn block', type: 'button', style: { marginTop: '12px' },
        onclick: () => {
          if (problem) { toast('Fix your goal weight first'); return; }
          const changed = g.main !== state.profile.goals.main || g.targetKg !== state.profile.goals.targetKg;
          if (changed || !g.startKg) { g.startKg = p.weightKg || null; g.startDate = dateKey(); }
          if (!changesWeight) g.targetKg = null;
          state.profile.goals = g;
          p.goal = info.weight === 'down' ? 'lose' : info.weight === 'up' ? 'gain' : 'maintain';
          save();
          applyGoalsToWorkouts();
          close(); app.render();
          toast('Goal saved. Your calories and workouts are updated');
        },
      }, 'Save my goal'),
    ];
  });
}

export function openLogWeight() {
  const input = h('input', { class: 'input', type: 'number', inputmode: 'decimal', step: '0.1', value: kgToDisplay(state.profile.weightKg), placeholder: weightUnit() });
  sheet('Log your weight', (close) => {
    setTimeout(() => { input.focus(); input.select(); }, 300);
    return [
      field(`Today's weight (${weightUnit()})`, input, 'Weigh yourself at the same time each time, like in the morning before eating. Once a week is plenty.'),
      h('button', {
        class: 'btn block', type: 'button',
        onclick: () => {
          const kg = displayToKg(input.value);
          if (!kg || kg < 25 || kg > 300) { toast('Enter your weight'); return; }
          logWeight(kg); close(); app.render(); toast('Weight saved');
        },
      }, 'Save'),
    ];
  });
}

// Progress toward your goal weight: { pct, left, reached }
export function weightProgress() {
  const p = state.profile, g = p.goals;
  if (!g.targetKg || !p.weightKg) return null;
  const start = g.startKg || p.weightKg;
  const total = Math.abs(g.targetKg - start) || 1;
  const done = MAIN_GOALS[mainGoal()].weight === 'down' ? start - p.weightKg : p.weightKg - start;
  const left = Math.abs(g.targetKg - p.weightKg);
  const reached = goalPace().dir === 'same';
  return { pct: reached ? 100 : Math.max(0, Math.min(100, (done / total) * 100)), left, reached, start };
}

function goalCard() {
  const p = state.profile;
  if (!p.goals.main) {
    return h('div', { class: 'card goal-card' },
      h('div', { style: { fontSize: '36px' } }, '🎯'),
      h('h3', { style: { fontSize: '20px', margin: '4px 0' } }, 'Set your goal'),
      h('p', { class: 'small muted', style: { marginBottom: '12px' } }, 'Tell the app where you want to get to. It will set your calories, protein and workouts to match.'),
      h('button', { class: 'btn block', type: 'button', onclick: editGoals }, 'Set my goal'));
  }
  const info = MAIN_GOALS[mainGoal()];
  const pace = goalPace();
  const prog = weightProgress();
  const eta = goalETA();
  const maint = maintenanceCalories();
  const est = estimatedCalories();
  const lastW = p.weights[p.weights.length - 1];
  const diff = est && maint ? est - maint : 0;
  return h('div', { class: 'card goal-card' },
    h('div', { class: 'card-title' },
      h('div', {}, h('div', { class: 'eyebrow' }, 'Your goal'), h('h3', { style: { fontSize: '22px' } }, `${info.emoji} ${info.label}`)),
      h('button', { class: 'btn soft small', type: 'button', onclick: editGoals }, icon('edit', 16), 'Edit')),

    prog && h('div', { class: 'goal-block' },
      h('div', { class: 'row between small' }, h('span', {}, `Start ${fmtW(prog.start)}`), h('b', {}, `Now ${fmtW(p.weightKg)}`), h('span', {}, `Goal ${fmtW(p.goals.targetKg)}`)),
      h('div', { class: 'bar', style: { color: 'var(--accent)', margin: '6px 0' } }, h('div', { style: { width: `${prog.pct}%` } })),
      h('div', { class: 'small' }, prog.reached
        ? h('b', {}, '🎉 You reached your goal weight! Calories are now set to keep you here. Set a new goal any time.')
        : [h('b', {}, `${kgToDisplay(prog.left)} ${weightUnit()} to go`), eta ? ` · ${etaText(eta)}` : ''])),

    h('div', { class: 'goal-block' },
      h('div', { class: 'goal-line' }, h('span', { class: 'goal-ic' }, '🍽️'),
        h('div', {}, h('b', {}, `${calorieGoal().toLocaleString()} cal · ${proteinGoal()}g protein a day`),
          h('div', { class: 'small muted' }, p.calorieOverride ? 'You set your calories yourself (below).'
            : !est ? 'Add your details below to get your own number.'
              : diff < 0 ? `${-diff} less than what keeps you the same (${maint.toLocaleString()}), so you lose about ${paceText(pace.lb)} a week.`
                : diff > 0 ? `${diff} more than what keeps you the same (${maint.toLocaleString()})${pace.lb ? `, so you gain about ${paceText(pace.lb)} a week` : ' to fuel your training'}.`
                  : 'About what keeps your weight the same.'))),
      h('div', { class: 'goal-line' }, h('span', { class: 'goal-ic' }, '🏋️'),
        h('div', {}, h('b', {}, `${p.goals.days} workouts a week · ${p.goals.minutes} min`),
          h('div', { class: 'small muted' }, `Set up to ${WORKOUT_GOALS[info.workout].label.toLowerCase()}.${state.workouts.plan ? '' : ' Make your plan in Workouts.'}`)))),

    h('div', { class: 'row between', style: { marginTop: '4px' } },
      h('span', { class: 'small muted' }, lastW ? `Last weigh-in: ${prettyDate(lastW.date, dateKey()).toLowerCase()}` : 'No weigh-ins yet'),
      h('button', { class: 'btn soft small', type: 'button', onclick: openLogWeight }, icon('plus', 16), 'Log weight')));
}

const ACTIVITY = [
  [1.2, 'Mostly sitting'],
  [1.375, 'Light (1-3 days)'],
  [1.55, 'Active (3-5 days)'],
  [1.725, 'Very active (6-7 days)'],
];

async function exportData() {
  const photos = {};
  for (const it of state.wardrobe.items) {
    if (!it.hasPhoto) continue;
    const b = await getPhoto(it.id).catch(() => null);
    if (b) photos[it.id] = await blobToDataURL(b);
  }
  // Homework proof photos
  for (const id of proofPhotoIds()) {
    const b = await getPhoto(id).catch(() => null);
    if (b) photos[id] = await blobToDataURL(b);
  }
  const data = JSON.stringify({ app: 'daily', exported: new Date().toISOString(), state, photos });
  const file = new File([data], `daily-backup-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Daily backup' }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = h('a', { href: URL.createObjectURL(file), download: file.name });
  document.body.append(a); a.click(); a.remove();
}

async function importData(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'daily' || !data.state) throw new Error('Not a Daily backup');
    if (!confirm('Replace everything in the app with this backup?')) return;
    await clearPhotos();
    for (const [id, url] of Object.entries(data.photos || {})) await putPhoto(id, await dataURLToBlob(url));
    replaceState(data.state);
    app.render();
    toast('Backup restored');
  } catch (e) {
    alert('That file could not be read as a Daily backup.');
  }
}

function render(root) {
  const p = state.profile;
  const metric = isMetric();
  const update = (fn) => { fn(); save(); app.render(); };

  // Height inputs
  let heightInputs;
  if (metric) {
    heightInputs = h('input', { class: 'input', type: 'number', inputmode: 'numeric', placeholder: 'cm', value: p.heightCm ? Math.round(p.heightCm) : '', onchange: (e) => update(() => { p.heightCm = Number(e.target.value) || null; }) });
  } else {
    const total = p.heightCm ? p.heightCm / 2.54 : null;
    let ft = total ? Math.floor(total / 12) : '';
    let inch = total ? Math.round(total % 12) : '';
    if (inch === 12) { ft += 1; inch = 0; }
    const setH = () => {
      const f = Number(ftIn.value) || 0, i = Number(inIn.value) || 0;
      update(() => { p.heightCm = f || i ? (f * 12 + i) * 2.54 : null; });
    };
    const ftIn = h('input', { class: 'input', type: 'number', inputmode: 'numeric', placeholder: 'ft', value: ft, onchange: setH });
    const inIn = h('input', { class: 'input', type: 'number', inputmode: 'numeric', placeholder: 'in', value: inch, onchange: setH });
    heightInputs = h('div', { class: 'field-row' }, ftIn, inIn);
  }

  const est = estimatedCalories();
  const goalInput = h('input', {
    class: 'input', type: 'number', inputmode: 'numeric', placeholder: est ? `${est} (estimated)` : '2000',
    value: p.calorieOverride || '', onchange: (e) => update(() => { p.calorieOverride = Number(e.target.value) || null; }),
  });
  const proteinInput = h('input', {
    class: 'input', type: 'number', inputmode: 'numeric', placeholder: `${proteinGoal()} (estimated)`,
    value: p.proteinOverride || '', onchange: (e) => update(() => { p.proteinOverride = Number(e.target.value) || null; }),
  });
  const fileIn = h('input', { type: 'file', accept: 'application/json,.json', style: { display: 'none' }, onchange: (e) => e.target.files[0] && importData(e.target.files[0]) });

  root.append(
    pageHead('More'),

    goalCard(),

    h('div', { class: 'section-label' }, 'About you'),
    h('div', { class: 'card' },
      field('Your name (for the greeting)', h('input', { class: 'input', value: p.name, placeholder: 'Optional', onchange: (e) => update(() => { p.name = e.target.value.trim(); }) })),
      field('Units', chips([['imperial', 'lb / ft'], ['metric', 'kg / cm']], p.units, (v) => update(() => { p.units = v; }))),
      field('Sex (used for the calorie math)', chips([['male', 'Male'], ['female', 'Female']], p.sex, (v) => update(() => { p.sex = v; }))),
      h('div', { class: 'field-row' },
        field('Age', h('input', { class: 'input', type: 'number', inputmode: 'numeric', value: p.age || '', onchange: (e) => update(() => { p.age = Number(e.target.value) || null; }) })),
        field(`Weight (${metric ? 'kg' : 'lb'})`, h('input', { class: 'input', type: 'number', inputmode: 'decimal', value: kgToDisplay(p.weightKg), onchange: (e) => update(() => { const kg = displayToKg(e.target.value); if (kg) logWeight(kg); else p.weightKg = null; }) }))),
      field('Height', heightInputs),
      field('How active are you?', chips(ACTIVITY, p.activity, (v) => update(() => { p.activity = v; }), { wrap: true }), 'Count your workouts here too.')),

    h('div', { class: 'section-label' }, 'Set it yourself (optional)'),
    h('div', { class: 'card' },
      h('div', { class: 'field-row' }, field('Calories', goalInput), field('Protein (g)', proteinInput)),
      h('p', { class: 'small muted' }, 'Leave these blank to use the numbers from your goal. The estimate is a starting point: if your weight isn\'t moving after 2–3 weeks, adjust by about 200.')),

    h('div', { class: 'section-label' }, 'Put it on your iPhone'),
    h('div', { class: 'card' },
      h('ol', { class: 'install-steps' },
        h('li', {}, 'Open this page in ', h('b', {}, 'Safari'), '.'),
        h('li', {}, 'Tap the ', h('b', {}, 'Share'), ' button (square with an arrow).'),
        h('li', {}, 'Tap ', h('b', {}, 'Add to Home Screen'), ', then ', h('b', {}, 'Add'), '.')),
      h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Everything is saved on your phone only. Nobody else can see it.')),

    h('div', { class: 'section-label' }, 'Backup'),
    h('div', { class: 'card' },
      h('p', { class: 'small muted', style: { marginBottom: '12px' } }, 'Save a backup file now and then. If you ever delete the app or get a new phone, you can restore it.'),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn soft', type: 'button', onclick: () => exportData().catch(() => toast('Backup failed')) }, 'Save backup'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => fileIn.click() }, 'Restore')),
      fileIn),

    h('button', {
      class: 'btn danger block', type: 'button', style: { marginTop: '8px' },
      onclick: async () => {
        if (!confirm('Erase ALL your data (workouts, food, clothes)? This cannot be undone.')) return;
        await clearPhotos().catch(() => {});
        resetState();
        app.render();
        toast('Everything erased');
      },
    }, 'Erase all data'),
    h('p', { class: 'small muted', style: { textAlign: 'center', marginTop: '18px' } }, 'Daily · v1'),
  );
}

export default { id: 'more', label: 'More', icon: 'more', render };
