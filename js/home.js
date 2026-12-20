// Home tab: a quick look at today.
import { state, dateKey, calorieGoal, proteinGoal, dayTotals } from './store.js';
import { app, h, icon, ring } from './ui.js';
import { todayWorkout, startToday, rankHead } from './workouts.js';
import { rankInfo } from './rank.js';
import { openAddFood } from './food.js';
import { todayOutfit, collage } from './outfits.js';
import { MAIN_GOALS, mainGoal, kgToDisplay, weightUnit, addDays } from './store.js';
import { weightProgress, openLogWeight, editGoals } from './more.js';
import { todoCard } from './todo.js';

// Goal progress, plus a weekly weigh-in reminder.
function goalCard() {
  const p = state.profile;
  if (!p.goals.main) {
    return h('div', { class: 'card tap', onclick: editGoals },
      h('div', { class: 'row' }, h('div', { class: 'home-badge', style: { background: 'var(--accent-soft)' } }, '🎯'),
        h('div', { class: 'grow' }, h('b', {}, 'Set your goal'), h('div', { class: 'small muted' }, 'Lose fat, build muscle, get stronger… the app sets your calories and workouts to match.'))));
  }
  const info = MAIN_GOALS[mainGoal()];
  const prog = weightProgress();
  const last = p.weights[p.weights.length - 1];
  const due = !last || last.date <= addDays(dateKey(), -7);
  return h('div', { class: 'card tap', onclick: () => app.go('more') },
    h('div', { class: 'card-title' },
      h('div', { class: 'row' }, h('div', { class: 'home-badge', style: { background: 'var(--accent-soft)' } }, info.emoji), h('h3', {}, info.label)),
      prog && h('span', { class: 'small muted' }, prog.reached ? 'Goal reached 🎉' : `${kgToDisplay(prog.left)} ${weightUnit()} to go`)),
    prog && h('div', { class: 'bar', style: { color: 'var(--accent)', margin: '2px 0 10px' } }, h('div', { style: { width: `${prog.pct}%` } })),
    due
      ? h('button', { class: 'btn soft block small', type: 'button', onclick: (e) => { e.stopPropagation(); openLogWeight(); } }, '⚖️ Time for a weigh-in')
      : h('div', { class: 'small muted' }, `${p.goals.days} workouts a week · eat ${calorieGoal().toLocaleString()} cal`));
}

// Your rank, right under the greeting.
function rankStrip() {
  const r = rankInfo();
  return h('div', { class: 'card tap', style: { '--rc': r.rank.color }, onclick: () => app.go('workouts') },
    rankHead(r),
    h('div', { class: 'xp-bar' }, h('div', { style: { width: `${r.levelPct}%` } })),
    h('div', { class: 'xp-nums' }, `${r.toNextLevel.toLocaleString()} XP to level ${r.level + 1}${r.streak > 1 ? ` · 🔥 ${r.streak} streak` : ''}`));
}

function greeting() {
  const hr = new Date().getHours();
  const part = hr < 5 ? 'Up late' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  return state.profile.name ? `${part}, ${state.profile.name}` : part;
}

function render(root) {
  const today = dateKey();
  const totals = dayTotals(today);
  const goal = calorieGoal();
  const pGoal = proteinGoal();
  const w = todayWorkout();
  const outfit = todayOutfit();

  root.append(h('header', { class: 'page-head', style: { flexDirection: 'column', alignItems: 'flex-start', gap: '2px' } },
    h('div', { class: 'hero-date' }, new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })),
    h('h1', {}, greeting())));
  root.append(rankStrip());
  root.append(todoCard());

  // Calories
  const left = goal - totals.cal;
  const r = ring(totals.cal, goal, 92, 10);
  r.style.color = 'var(--food)';
  r.append(h('div', { class: 'ring-center' }, h('div', { style: { fontWeight: 750, fontSize: '18px' } }, Math.abs(left)), h('div', { class: 'lbl' }, left >= 0 ? 'left' : 'over')));
  root.append(h('div', { class: 'card tap', onclick: () => app.go('food') },
    h('div', { class: 'card-title' }, h('div', { class: 'row' }, h('div', { class: 'home-badge food' }, icon('food')), h('h3', {}, 'Calories')),
      h('button', { class: 'btn food soft small', type: 'button', onclick: (e) => { e.stopPropagation(); openAddFood(today); } }, icon('plus', 16), 'Log food')),
    h('div', { class: 'row', style: { gap: '18px' } }, r,
      h('div', { class: 'grow' },
        h('div', { class: 'row between small' }, h('span', { class: 'muted' }, 'Eaten'), h('b', {}, `${totals.cal} / ${goal}`)),
        h('div', { class: 'bar', style: { color: 'var(--food)', margin: '6px 0 12px' } }, h('div', { style: { width: `${Math.min(100, (totals.cal / goal) * 100)}%` } })),
        h('div', { class: 'row between small' }, h('span', { class: 'muted' }, 'Protein'), h('b', {}, `${totals.protein} / ${pGoal}g`)),
        h('div', { class: 'bar', style: { color: 'var(--protein)', marginTop: '6px' } }, h('div', { style: { width: `${Math.min(100, (totals.protein / pGoal) * 100)}%` } }))))));

  root.append(goalCard());

  // Workout
  let workoutBody;
  if (!w) {
    workoutBody = [h('p', { class: 'muted small', style: { marginBottom: '12px' } }, 'No plan yet. Make your weekly plan in a few taps.'),
      h('button', { class: 'btn workout soft block', type: 'button', onclick: (e) => { e.stopPropagation(); app.go('workouts'); } }, 'Make my plan')];
  } else if (w.inProgress) {
    workoutBody = [h('p', { class: 'muted small', style: { marginBottom: '12px' } }, 'Your workout is in progress.'),
      h('button', { class: 'btn workout block', type: 'button', onclick: (e) => { e.stopPropagation(); app.go('workouts'); } }, icon('play', 18), 'Continue workout')];
  } else if (w.day.type === 'rest') {
    workoutBody = [h('div', { style: { fontSize: '20px', fontWeight: 700 } }, `${w.info.emoji} Rest day`),
      h('p', { class: 'muted small', style: { marginTop: '2px' } }, w.info.sub)];
  } else {
    workoutBody = [
      h('div', { style: { fontSize: '20px', fontWeight: 700 } }, `${w.info.emoji} ${w.info.label}`),
      h('p', { class: 'muted small', style: { margin: '2px 0 12px' } }, w.doneToday ? 'Done for today. Nice work! ✅' : `${w.day.exercises.length} exercises · ${w.minutes} min timer`),
      !w.doneToday && h('button', { class: 'btn workout block', type: 'button', onclick: (e) => { e.stopPropagation(); app.go('workouts'); startToday(); } }, icon('play', 18), 'Start workout'),
    ];
  }
  root.append(h('div', { class: 'card tap', onclick: () => app.go('workouts') },
    h('div', { class: 'card-title' }, h('div', { class: 'row' }, h('div', { class: 'home-badge workout' }, icon('dumbbell')), h('h3', {}, 'Today\'s workout'))),
    workoutBody));

  // Outfit
  root.append(h('div', { class: 'card tap', onclick: () => app.go('outfits') },
    h('div', { class: 'card-title' }, h('div', { class: 'row' }, h('div', { class: 'home-badge outfit' }, icon('shirt')), h('h3', {}, 'Today\'s outfit'))),
    outfit && outfit.length
      ? collage(outfit.map((i) => i.id))
      : [h('p', { class: 'muted small', style: { marginBottom: '12px' } }, state.wardrobe.items.length ? 'Not picked yet. Let the outfit maker choose one for you.' : 'Add your clothes and get outfit ideas.'),
        h('button', { class: 'btn outfit soft block', type: 'button', onclick: (e) => { e.stopPropagation(); app.go('outfits'); } }, state.wardrobe.items.length ? 'Pick an outfit' : 'Add clothes')]));
}

export default { id: 'home', label: 'Today', icon: 'home', render };
