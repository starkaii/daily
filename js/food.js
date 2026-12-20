// Food tab: log what you eat, see calories and protein vs. your goal.
import { state, save, uid, dateKey, addDays, keyToDate, calorieGoal, proteinGoal, dayTotals } from './store.js';
import { app, h, icon, pageHead, chips, sheet, toast, field, ring, prettyDate } from './ui.js';
import { COMMON_FOODS } from './foods-data.js';
import { parseMeal, sizeItem, stepFor } from './meal-parser.js';

const MEALS = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snacks']];
let viewDay = null; // which day you're looking at (null = today)

function guessMeal() {
  const hr = new Date().getHours();
  if (hr < 11) return 'breakfast';
  if (hr < 15) return 'lunch';
  if (hr < 21) return 'dinner';
  return 'snack';
}

function recentFoods() {
  const seen = new Set();
  const out = [];
  const days = Object.keys(state.food.log).sort().reverse();
  for (const d of days) {
    for (const it of [...state.food.log[d]].reverse()) {
      if (seen.has(it.name)) continue;
      seen.add(it.name);
      out.push({ id: 'r:' + it.name, name: it.name, cal: it.cal, protein: it.protein });
      if (out.length >= 8) return out;
    }
  }
  return out;
}

function addEntry(day, food, servings, meal) {
  (state.food.log[day] ||= []).push({ id: uid(), name: food.name, cal: Number(food.cal) || 0, protein: Number(food.protein) || 0, servings, meal });
  save();
}

// "Describe your meal": type what you ate, get calories for each part.
function describeView(day, ui, close, refill, mealChips) {
  const box = h('textarea', {
    class: 'input describe-box', rows: 3, value: ui.text,
    placeholder: 'e.g. 2 scrambled eggs, 2 slices of toast with butter and a glass of orange juice',
    oninput: (e) => { ui.text = e.target.value; ui.edits = null; clearTimeout(ui.timer); ui.timer = setTimeout(draw, 250); },
  });
  const out = h('div');

  function draw() {
    if (!ui.text.trim()) {
      out.replaceChildren(h('div', { class: 'describe-tips' },
        h('div', { class: 'section-label' }, 'Tips'),
        h('ul', {},
          h('li', {}, 'Say how much: "2 eggs", "a cup of rice", "6 oz steak", "half a sandwich"'),
          h('li', {}, 'Sizes work too: "large fries", "small coke"'),
          h('li', {}, 'Add the extras: "with butter", "with ranch", "cooked in oil"'))));
      return;
    }
    if (!ui.edits) {
      const r = parseMeal(ui.text, state.food.saved);
      ui.edits = r.items;
      ui.unknown = r.unknown;
      if (r.meal && !ui.mealPicked && r.meal !== ui.meal) { ui.meal = r.meal; mealRow.replaceChildren(chips(MEALS, ui.meal, pickMeal)); }
    }
    const items = ui.edits;
    const total = items.reduce((n, i) => n + i.cal, 0);
    const prot = items.reduce((n, i) => n + i.protein, 0);
    out.replaceChildren(
      items.length ? h('div', { class: 'list', style: { marginTop: '12px' } }, items.map((it, idx) => h('div', { class: 'list-item meal-item' },
        h('div', { class: 'grow' },
          h('div', { class: 'title' }, it.label || it.food.name),
          h('div', { class: 'meta' }, `${it.amount}${it.food.mine ? '' : ` · ≈${it.grams} g`}${it.protein ? ` · ${it.protein}g protein` : ''}`)),
        h('div', { class: 'stepper small-stepper' },
          h('button', { type: 'button', 'aria-label': 'Less', onclick: () => { const s = stepFor(it.qty - 0.01); items[idx] = sizeItem({ ...it, qty: Math.max(0.25, it.qty - s), unit: it.unit }); draw(); } }, '−'),
          h('button', { type: 'button', 'aria-label': 'More', onclick: () => { items[idx] = sizeItem({ ...it, qty: it.qty + stepFor(it.qty), unit: it.unit }); draw(); } }, '+')),
        h('span', { class: 'end meal-cal' }, `${it.cal}`),
        h('button', { class: 'icon-btn plain', type: 'button', 'aria-label': 'Remove', onclick: () => { items.splice(idx, 1); draw(); } }, icon('close', 16)))))
        : h('p', { class: 'muted small', style: { marginTop: '12px' } }, 'No foods found yet. Keep typing…'),
      ui.unknown.length > 0 && h('div', { class: 'unknown-box' },
        h('div', { class: 'small' }, h('b', {}, 'Didn\'t recognize: '), 'tap one to add it with your own calories.'),
        h('div', { class: 'fix-row' }, ui.unknown.map((w) => h('button', {
          class: 'fix-chip', type: 'button',
          onclick: () => { ui.mode = 'custom'; ui.q = w.replace(/\b\w/g, (c) => c.toUpperCase()); refill(); },
        }, `+ ${w}`)))),
      items.length > 0 && h('div', { class: 'meal-total' },
        h('div', {}, h('div', { class: 'big-num' }, `${total} cal`), h('div', { class: 'small muted' }, `${prot}g protein · estimate`)),
        h('button', {
          class: 'btn food', type: 'button',
          onclick: () => {
            for (const it of items) addEntry(day, { name: `${it.label || it.food.name}${it.amount ? ` (${it.amount})` : ''}`, cal: it.cal, protein: it.protein }, 1, ui.meal);
            close(); app.render(); toast(`Added ${items.length} food${items.length === 1 ? '' : 's'}, ${total} cal`);
          },
        }, `Add to ${MEALS.find(([k]) => k === ui.meal)[1]}`)),
    );
  }
  const pickMeal = (v) => { ui.meal = v; ui.mealPicked = true; mealRow.replaceChildren(chips(MEALS, ui.meal, pickMeal)); };
  const mealRow = h('div', {}, chips(MEALS, ui.meal, pickMeal));
  draw();
  setTimeout(() => { if (!ui.text) box.focus(); }, 300);
  return [
    field('Meal', mealRow),
    h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'What did you eat?'), box),
    out,
    h('button', { class: 'btn ghost block', type: 'button', style: { marginTop: '14px' }, onclick: () => { ui.mode = 'search'; refill(); } }, icon('food', 18), 'Search the food list instead'),
  ];
}

export function openAddFood(day = dateKey(), meal = guessMeal()) {
  const ui = { meal, q: '', selected: null, servings: 1, mode: 'describe', text: '', edits: null, unknown: [] };
  sheet('Add food', (close, refill) => {
    const mealChips = chips(MEALS, ui.meal, (v) => { ui.meal = v; refill(); });

    if (ui.mode === 'describe') return describeView(day, ui, close, refill, mealChips);

    if (ui.mode === 'custom') {
      const name = h('input', { class: 'input', placeholder: 'e.g. Mom\'s lasagna', value: ui.q });
      const cal = h('input', { class: 'input', type: 'number', inputmode: 'numeric', placeholder: '0' });
      const protein = h('input', { class: 'input', type: 'number', inputmode: 'numeric', placeholder: '0' });
      const keep = h('input', { type: 'checkbox', checked: true });
      setTimeout(() => (ui.q ? cal : name).focus(), 300);
      return [
        field('Meal', mealChips),
        field('Food name', name),
        h('div', { class: 'field-row' }, field('Calories', cal), field('Protein (g)', protein)),
        h('label', { class: 'check-row' }, keep, 'Save to My Foods for next time'),
        h('button', {
          class: 'btn food block', type: 'button', style: { marginBottom: '10px' },
          onclick: () => {
            if (!name.value.trim() || cal.value === '') { toast('Add a name and calories'); return; }
            const food = { id: uid(), name: name.value.trim(), cal: Number(cal.value), protein: Number(protein.value) || 0 };
            if (keep.checked && !state.food.saved.some((f) => f.name.toLowerCase() === food.name.toLowerCase())) state.food.saved.push(food);
            addEntry(day, food, 1, ui.meal);
            close(); app.render(); toast(`Added ${food.name}`);
          },
        }, 'Add'),
        h('button', { class: 'btn ghost block', type: 'button', onclick: () => { ui.mode = ui.text ? 'describe' : 'search'; refill(); } }, ui.text ? 'Back to my meal' : 'Back to search'),
      ];
    }

    const search = h('input', {
      class: 'input', type: 'search', placeholder: 'Search foods…', value: ui.q, autocomplete: 'off',
      oninput: (e) => { ui.q = e.target.value; ui.selected = null; drawResults(); },
    });
    const results = h('div');

    const row = (f) => {
      const isSel = ui.selected && ui.selected.id === f.id;
      const item = h('button', {
        class: 'list-item food-result' + (isSel ? ' selected' : ''), type: 'button',
        onclick: () => { ui.selected = isSel ? null : f; ui.servings = 1; drawResults(); },
      },
      h('div', { class: 'grow' }, h('div', { class: 'title' }, f.name), h('div', { class: 'meta' }, `${f.cal} cal${f.protein ? ` · ${f.protein}g protein` : ''}`)),
      h('span', { class: 'end' }, icon(isSel ? 'check' : 'plus', 20)));
      if (!isSel) return item;
      return [item, h('div', { class: 'list-item', style: { background: 'var(--food-soft)' } },
        h('div', { class: 'stepper' },
          h('button', { type: 'button', onclick: () => { ui.servings = Math.max(0.5, ui.servings - 0.5); drawResults(); } }, '−'),
          h('span', {}, `${ui.servings}×`),
          h('button', { type: 'button', onclick: () => { ui.servings = Math.min(20, ui.servings + 0.5); drawResults(); } }, '+')),
        h('span', { class: 'small muted grow' }, `${Math.round(f.cal * ui.servings)} cal`),
        h('button', {
          class: 'btn food small', type: 'button',
          onclick: () => { addEntry(day, f, ui.servings, ui.meal); close(); app.render(); toast(`Added ${f.name}`); },
        }, 'Add'))];
    };

    function drawResults() {
      const q = ui.q.trim().toLowerCase();
      const mine = state.food.saved.map((f) => ({ ...f, mine: true }));
      const groups = [];
      if (!q) {
        const recent = recentFoods();
        if (recent.length) groups.push(['Recent', recent]);
        if (mine.length) groups.push(['My foods', mine]);
        groups.push(['Common foods', COMMON_FOODS]);
      } else {
        const match = (f) => f.name.toLowerCase().includes(q);
        const m = [...mine.filter(match), ...COMMON_FOODS.filter(match)];
        if (m.length) groups.push(['Results', m]);
      }
      results.replaceChildren(
        h('button', { class: 'btn food block', type: 'button', style: { margin: '4px 0 6px' }, onclick: () => { ui.mode = 'describe'; refill(); } },
          '✍️ Describe what you ate'),
        h('button', { class: 'btn food soft block', type: 'button', style: { margin: '4px 0 6px' }, onclick: () => { ui.mode = 'custom'; refill(); } },
          icon('plus', 18), q ? `Add "${ui.q.trim()}" with my own calories` : 'Enter my own food'),
        ...groups.map(([label, list]) => [
          h('div', { class: 'section-label' }, label),
          h('div', { class: 'list' }, list.map(row)),
        ]).flat(),
        !groups.length && h('p', { class: 'muted small', style: { textAlign: 'center', marginTop: '16px' } }, 'No matches. Add it with your own calories above.'),
      );
    }
    drawResults();
    return [field('Meal', mealChips), search, results];
  });
}

function editEntry(day, entry) {
  sheet(entry.name, (close, refill) => [
    h('p', { class: 'muted', style: { marginBottom: '14px' } }, `${entry.cal} cal per serving${entry.protein ? ` · ${entry.protein}g protein` : ''}`),
    field('Servings', h('div', { class: 'stepper', style: { background: 'var(--card-2)' } },
      h('button', { type: 'button', style: { background: 'var(--card)' }, onclick: () => { entry.servings = Math.max(0.5, entry.servings - 0.5); save(); refill(); app.render(); } }, '−'),
      h('span', {}, `${entry.servings}×`),
      h('button', { type: 'button', style: { background: 'var(--card)' }, onclick: () => { entry.servings = Math.min(20, entry.servings + 0.5); save(); refill(); app.render(); } }, '+'))),
    field('Meal', chips(MEALS, entry.meal, (v) => { entry.meal = v; save(); refill(); app.render(); })),
    h('button', {
      class: 'btn danger block', type: 'button', style: { marginTop: '6px' },
      onclick: () => {
        state.food.log[day] = state.food.log[day].filter((x) => x.id !== entry.id);
        if (!state.food.log[day].length) delete state.food.log[day];
        save(); close(); app.render();
      },
    }, icon('trash', 18), 'Remove'),
  ]);
}

function weekChart(day) {
  const goal = calorieGoal();
  const keys = Array.from({ length: 7 }, (_, i) => addDays(day, i - 6));
  const vals = keys.map((k) => dayTotals(k).cal);
  const max = Math.max(goal * 1.2, ...vals);
  return h('div', { class: 'card' },
    h('div', { class: 'card-title' }, h('h3', {}, 'Last 7 days'), h('span', { class: 'small muted' }, `Goal ${goal}`)),
    h('div', { class: 'week-chart' }, keys.map((k, i) => h('div', {
      class: 'col' + (k === day ? ' today' : ''),
      role: 'button', style: { cursor: 'pointer' },
      title: `${vals[i]} cal`,
      onclick: () => { viewDay = k; app.render(); },
    },
    h('div', { class: 'small', style: { fontSize: '10px', color: 'var(--muted)', fontWeight: 600 } }, vals[i] ? vals[i] : ''),
    h('div', { class: 'b' + (vals[i] > goal * 1.1 ? ' over' : '') + (!vals[i] ? ' zero' : ''), style: { height: `${Math.max(3, (vals[i] / max) * 80)}px` } }),
    h('div', { class: 'd' }, keyToDate(k).toLocaleDateString(undefined, { weekday: 'narrow' }))))));
}

function render(root) {
  const today = dateKey();
  const day = viewDay && viewDay <= today ? viewDay : today;
  const entries = state.food.log[day] || [];
  const totals = dayTotals(day);
  const goal = calorieGoal();
  const pGoal = proteinGoal();
  const left = goal - totals.cal;

  const r = ring(totals.cal, goal, 132, 13);
  r.append(h('div', { class: 'ring-center' },
    h('div', { class: 'big' }, Math.abs(left)),
    h('div', { class: 'lbl' }, left >= 0 ? 'cal left' : 'cal over')));

  root.append(
    pageHead('Food', h('button', { class: 'icon-btn food', type: 'button', 'aria-label': 'Add food', onclick: () => openAddFood(day) }, icon('plus'))),
    h('div', { class: 'date-nav' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Previous day', onclick: () => { viewDay = addDays(day, -1); app.render(); } }, icon('left', 20)),
      h('button', { class: 'label', type: 'button', style: { border: 0, background: 'none' }, onclick: () => { viewDay = null; app.render(); } }, prettyDate(day, today)),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Next day', disabled: day >= today, style: { opacity: day >= today ? 0.35 : 1 }, onclick: () => { viewDay = addDays(day, 1); app.render(); } }, icon('right', 20))),
    h('div', { class: 'card food-summary' }, r,
      h('div', { class: 'details' },
        h('div', { class: 'line' }, h('span', { class: 'muted' }, 'Eaten'), h('b', {}, totals.cal)),
        h('div', { class: 'line' }, h('span', { class: 'muted' }, 'Goal'), h('b', {}, goal)),
        h('div', { class: 'line', style: { marginTop: '10px' } }, h('span', { class: 'muted' }, 'Protein'), h('b', {}, `${totals.protein} / ${pGoal}g`)),
        h('div', { class: 'bar', style: { color: 'var(--protein)' } }, h('div', { style: { width: `${Math.min(100, (totals.protein / pGoal) * 100)}%` } })))),
  );

  for (const [meal, label] of MEALS) {
    const items = entries.filter((e) => e.meal === meal);
    const cal = Math.round(items.reduce((n, e) => n + e.cal * e.servings, 0));
    root.append(
      h('div', { class: 'row between', style: { margin: '20px 4px 8px' } },
        h('div', { class: 'section-label', style: { margin: 0 } }, label, cal ? ` · ${cal} cal` : ''),
        h('button', { class: 'btn food soft small', type: 'button', onclick: () => openAddFood(day, meal) }, icon('plus', 16), 'Add')),
      items.length
        ? h('div', { class: 'list' }, items.map((e) => h('button', { class: 'list-item', type: 'button', onclick: () => editEntry(day, e) },
          h('div', { class: 'grow' }, h('div', { class: 'title' }, e.name), h('div', { class: 'meta' }, `${e.servings !== 1 ? `${e.servings} servings · ` : ''}${Math.round((e.protein || 0) * e.servings)}g protein`)),
          h('span', { class: 'end' }, `${Math.round(e.cal * e.servings)} cal`))))
        : null,
    );
  }

  root.append(h('div', { style: { height: '10px' } }), weekChart(day));
  if (!state.profile.weightKg && !state.profile.calorieOverride) {
    root.append(h('div', { class: 'card tap', onclick: () => app.go('more') },
      h('div', { class: 'row' }, h('div', { class: 'home-badge food' }, icon('flame')),
        h('div', { class: 'grow' }, h('b', {}, 'Set your calorie goal'), h('div', { class: 'small muted' }, 'Right now it\'s a default 2,000. Add your details in More to get your own number.')))));
  }
}

export default { id: 'food', label: 'Food', icon: 'food', render };
