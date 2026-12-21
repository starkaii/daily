// Workouts tab: a random weekly schedule (legs / arms / full body),
// exercise demos, and a workout timer.
import { state, save, uid, dateKey, addDays, keyToDate, weightUnit, MAIN_GOALS, mainGoal } from './store.js';
import { app, h, icon, pageHead, chips, sheet, toast, field, empty, prettyDate, ring } from './ui.js';
import { byId, generateDay, generateWeekTypes, estimateMinutes, alternatives, videoURL, GOALS, GEAR, GEAR_INFO, ALL_GEAR, gearOf, needsLabel, DAY_TYPES, TRAIN_TYPES, EXERCISES, MUSCLE_ORDER, suggestFor } from './exercises.js';
import { demo, demoCard, unlockAudio, beep } from './demo.js';
import { scanEquipment, loadModel, photoButtons, scanPreview } from './scanner.js';
import { RANKS, XP, xpForLevel, rankInfo, awardWorkout, checkMissedDays, xpLog } from './rank.js';

const W = () => state.workouts;
const exName = (id) => byId(id)?.name || 'Exercise';
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

let selectedDay = null; // index 0-6 of the day you're looking at (null = today)

// ---------- Week helpers ----------
const todayIndex = () => (new Date().getDay() + 6) % 7; // Monday = 0
const mondayKey = () => addDays(dateKey(), -todayIndex());
const dayKey = (i) => addDays(W().plan.week.start, i);
const dayDone = (i) => W().history.some((x) => x.date === dayKey(i));

function buildWeek(types) {
  const s = W().plan.settings;
  return types.map((type) => ({ type, exercises: generateDay(type, s) }));
}

function newWeek() {
  const s = W().plan.settings;
  W().plan.week = { start: mondayKey(), days: buildWeek(generateWeekTypes(s.restDays)) };
}

function ensureWeek() {
  const p = W().plan;
  // Take XP for skipped days first, while last week's schedule is still saved.
  const missed = p ? checkMissedDays() : [];
  if (missed.length) setTimeout(() => penaltySheet(missed[0]), 500);
  if (p && (!p.week || p.week.start !== mondayKey())) { newWeek(); save(); }
}

// ---------- Rank & XP ----------
// Darken (amt < 0) or lighten (amt > 0) a #rrggbb color.
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// Rank icon: a rounded square with the rank letter, like the other section icons.
export function rankBadge(rank, size = 44) {
  const c = rank.color;
  const n = parseInt(c.slice(1), 16);
  const light = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 170;
  return h('span', {
    class: 'rank-badge',
    style: { width: `${size}px`, height: `${size}px`, borderRadius: `${Math.round(size * 0.3)}px`, fontSize: `${Math.round(size * 0.48)}px`,
      '--rc': c, '--rc2': shade(c, -0.3), color: light ? '#17130a' : '#fff' },
  }, rank.id);
}

// Header row used by the rank cards: icon, "B-Rank · Elite", level.
export function rankHead(r) {
  return h('div', { class: 'card-title' },
    h('div', { class: 'row' }, rankBadge(r.rank, 44),
      h('div', {}, h('h3', {}, `${r.rank.id}-Rank · ${r.rank.title}`), h('div', { class: 'small muted' }, `${r.xp.toLocaleString()} XP total`))),
    h('span', { class: 'rank-lv-tag' }, `Level ${r.level}`));
}

export function rankCard() {
  const r = rankInfo();
  const p = W().plan;
  const t = todayIndex();
  const todayPlanned = p && p.week.days[t].type !== 'rest' && !dayDone(t);
  const goal = p ? 7 - p.settings.restDays : 0;
  const stat = (value, label, cls = '') => h('div', { class: 'rank-stat ' + cls }, h('b', {}, value), h('span', {}, label));
  return h('div', { class: 'card tap', style: { '--rc': r.rank.color }, onclick: rankSheet },
    rankHead(r),
    h('div', { class: 'xp-bar' }, h('div', { style: { width: `${r.levelPct}%` } })),
    h('div', { class: 'row between xp-nums' },
      h('span', {}, `${r.toNextLevel.toLocaleString()} XP to level ${r.level + 1}`),
      h('span', {}, 'See ranks ›')),
    h('div', { class: 'rank-stats' },
      stat(`🔥 ${r.streak}`, 'Streak', r.streak > 1 ? 'hot' : ''),
      stat(p ? `${Math.min(weekCount(), goal)}/${goal}` : '–', weekCount() >= goal && p ? 'Week ✅' : 'This week'),
      stat(r.next ? `${r.next.id}` : 'MAX', r.next ? `at Lv ${r.next.level}` : 'Top rank')),
    todayPlanned && h('div', { class: 'rank-warn' }, `⚠️ Workout day. Skip it and you lose ${-XP.missedDay} XP.`));
}

function rankSheet() {
  const r = rankInfo();
  const log = xpLog().slice(0, 25);
  sheet('Your rank', () => [
    h('div', { class: 'rank-hero', style: { '--rc': r.rank.color } }, rankBadge(r.rank, 72),
      h('h2', {}, `${r.rank.id}-Rank · ${r.rank.title}`),
      h('div', { class: 'xp-bar' }, h('div', { style: { width: `${r.levelPct}%` } })),
      h('div', { class: 'muted small' }, `Level ${r.level} · ${r.xp.toLocaleString()} XP · best streak ${r.bestStreak}`)),
    h('div', { class: 'section-label' }, 'Ranks'),
    h('div', { class: 'rank-ladder' }, RANKS.map((k) => h('div', { class: 'rank-step' + (k.id === r.rank.id ? ' on' : '') + (r.level < k.level ? ' locked' : ''), style: { '--rc': k.color } },
      rankBadge(k, 36), h('div', { class: 'grow' }, h('b', {}, `${k.id}-Rank · ${k.title}`), h('div', { class: 'small muted' }, `Level ${k.level}+ (${xpForLevel(k.level).toLocaleString()} XP)`)),
      k.id === r.rank.id ? h('span', { class: 'pill', style: { color: k.color } }, 'YOU') : r.level < k.level ? h('span', { class: 'muted' }, '🔒') : null))),
    h('div', { class: 'section-label' }, 'How XP works'),
    h('ul', { class: 'xp-rules' },
      h('li', {}, `Finish a workout: +${XP.workout}, plus +${XP.perSet} for every set`),
      h('li', {}, `Every set done: +${XP.allSets} · Today's planned workout: +${XP.scheduled}`),
      h('li', {}, `New personal best (more weight or reps): +${XP.pr} each`),
      h('li', {}, 'Streak of planned days in a row: up to +50%'),
      h('li', {}, `Hit your workouts-per-week goal: +${XP.weekGoal}`),
      h('li', { class: 'bad' }, `Skip a planned workout day: ${XP.missedDay}. Your streak resets.`),
      h('li', { class: 'bad' }, `A whole week with no workouts: ${XP.idleWeek}`),
      h('li', {}, 'Lose enough XP and your level and rank go down.')),
    log.length > 0 && h('div', { class: 'section-label' }, 'Recent XP'),
    log.length > 0 && h('div', { class: 'list' }, log.map((x) => h('div', { class: 'list-item' },
      h('div', { class: 'grow' }, h('div', { class: 'title' }, x.reason), h('div', { class: 'meta' }, prettyDate(x.date, dateKey()))),
      h('span', { class: 'end ' + (x.amount < 0 ? 'xp-neg' : 'xp-pos') }, `${x.amount > 0 ? '+' : ''}${x.amount} XP`)))),
  ]);
}

// Shown after finishing a workout.
function xpResultSheet(res) {
  const { lines, total, before, after } = res;
  const rankUp = after.rank.id !== before.rank.id;
  const lvlUp = after.level > before.level;
  sheet('Workout complete', () => {
    const bar = h('div', { style: { width: `${lvlUp ? 0 : before.levelPct}%` } });
    setTimeout(() => { bar.style.width = `${after.levelPct}%`; }, 350);
    return [
      rankUp && h('div', { class: 'rank-up', style: { '--rc': after.rank.color } }, rankBadge(after.rank, 64),
        h('div', { class: 'rank-up-text' }, 'Rank up!'), h('div', { class: 'rank-up-sub' }, `You're now ${after.rank.id}-Rank · ${after.rank.title}`)),
      !rankUp && lvlUp && h('div', { class: 'rank-up', style: { '--rc': after.rank.color } }, rankBadge(after.rank, 56),
        h('div', { class: 'rank-up-text' }, `Level ${after.level}!`), h('div', { class: 'rank-up-sub' }, 'Level up. Keep going.')),
      h('div', { class: 'xp-total' }, `+${total} XP`),
      h('div', { class: 'list' }, lines.map(([label, v]) => h('div', { class: 'list-item' }, h('div', { class: 'grow' }, label), h('span', { class: 'end xp-pos' }, `+${v}`)))),
      h('div', { class: 'row between small', style: { marginTop: '14px' } }, h('b', {}, `Level ${after.level}`), h('span', { class: 'muted' }, `${after.toNextLevel} XP to level ${after.level + 1}`)),
      h('div', { class: 'xp-bar', style: { '--rc': after.rank.color, marginTop: '8px' } }, bar),
    ];
  });
}

function penaltySheet(res) {
  const { before, after, list } = res;
  const lost = list.reduce((n, p) => n + p.amount, 0);
  const rankDown = after.rank.id !== before.rank.id;
  sheet('You lost XP', () => [
    h('div', { class: 'rank-up down', style: { '--rc': after.rank.color } },
      rankDown ? rankBadge(after.rank, 56) : null,
      h('div', { class: 'rank-up-text' }, rankDown ? 'Rank down' : `${lost} XP`),
      h('div', { class: 'rank-up-sub' },rankDown ? `You dropped to Rank ${after.rank.id}. Train to win it back.` : after.level < before.level ? `You dropped to level ${after.level}.` : 'Skipped workouts cost XP.')),
    h('div', { class: 'list' }, list.map((p) => h('div', { class: 'list-item' },
      h('div', { class: 'grow' }, h('div', { class: 'title' }, p.reason), h('div', { class: 'meta' }, prettyDate(p.date, dateKey()))),
      h('span', { class: 'end xp-neg' }, `${p.amount} XP`)))),
    h('p', { class: 'small muted', style: { marginTop: '12px' } }, 'Rest days never cost XP. Want fewer workout days? Change it in your goal on the More tab.'),
  ]);
}

function shuffleRestOfWeek() {
  const p = W().plan;
  const t = todayIndex();
  // Keep days that are already done (and days before today).
  let keep = 0;
  while (keep < 7 && (keep < t || dayDone(keep))) keep++;
  const fixed = p.week.days.slice(0, keep).map((d) => d.type);
  const types = generateWeekTypes(p.settings.restDays, fixed);
  for (let i = keep; i < 7; i++) p.week.days[i] = { type: types[i], exercises: generateDay(types[i], p.settings) };
  save();
}

// ---------- Exercise demo sheet ----------
function exerciseSheet(entry, opts = {}) {
  const ex = byId(entry.exId);
  sheet(ex.name, (close, refill) => {
    const parts = [
      demoCard(ex, { steps: ex.steps }),
      h('div', { class: 'row', style: { gap: '6px', margin: '12px 0 4px', flexWrap: 'wrap' } },
        h('span', { class: 'pill' }, ex.m), h('span', { class: 'pill' }, needsLabel(ex)),
        entry.sets && h('span', { class: 'pill workout' }, `${entry.sets} × ${entry.reps}`)),
      h('ol', { class: 'tips' }, ex.tips.map((t) => h('li', {}, t))),
      h('a', { class: 'btn ghost block', href: videoURL(ex), target: '_blank', rel: 'noopener', style: { marginBottom: '10px', textDecoration: 'none' } }, icon('play', 18), 'Watch a video'),
    ];
    if (opts.editable) {
      const sets = h('input', { class: 'input', type: 'number', inputmode: 'numeric', min: 1, max: 10, value: entry.sets });
      const reps = h('input', { class: 'input', value: entry.reps });
      parts.push(
        h('div', { class: 'section-label' }, 'Change it'),
        h('div', { class: 'field-row' }, field('Sets', sets), field('Reps (or time)', reps)),
        h('button', {
          class: 'btn workout block', type: 'button', style: { marginBottom: '10px' },
          onclick: () => {
            entry.sets = Math.max(1, Math.min(10, Number(sets.value) || entry.sets));
            entry.reps = reps.value.trim() || entry.reps;
            save(); close(); app.render();
          },
        }, 'Save'),
        h('div', { class: 'btn-row' },
          h('button', {
            class: 'btn ghost', type: 'button',
            onclick: () => {
              const alts = alternatives(entry.exId, gearOf(W().plan.settings)).filter((e) => !opts.list.some((x) => x.exId === e.id));
              if (!alts.length) { toast('No other options for this one'); return; }
              entry.exId = alts[Math.floor(Math.random() * alts.length)].id;
              save(); app.render(); close();
              exerciseSheet(entry, opts);
            },
          }, icon('swap', 18), 'Swap'),
          h('button', {
            class: 'btn danger', type: 'button',
            onclick: () => { opts.list.splice(opts.list.indexOf(entry), 1); save(); close(); app.render(); },
          }, icon('trash', 18), 'Remove')));
    }
    return parts;
  });
}

function pickExercise(title, onPick) {
  sheet(title, () => MUSCLE_ORDER.map((m) => [m, EXERCISES.filter((e) => e.m === m)]).filter(([, l]) => l.length).map(([m, exs]) => [
    h('div', { class: 'section-label' }, m),
    h('div', { class: 'list' }, exs.map((e) => h('button', {
      class: 'list-item', type: 'button',
      onclick: (ev) => { onPick(e); ev.target.closest('.sheet-backdrop').click(); },
    }, h('div', { class: 'grow' }, h('div', { class: 'title' }, e.name), h('div', { class: 'meta' }, needsLabel(e)))))),
  ]));
}

// Pick 1 of 5 exercises that fit the day's type. "Show 5 different" rerolls,
// and "See every exercise" falls back to the full list.
function pickFive(type, list, onPick) {
  const info = DAY_TYPES[type]?.patterns ? DAY_TYPES[type] : DAY_TYPES.full;
  let seen = [];
  sheet('Add a workout', (close, refill) => {
    const taken = list.map((e) => e.exId);
    let picks = suggestFor(type, W().plan?.settings || workoutDefaults(), [...taken, ...seen]);
    if (!picks.length && seen.length) { seen = []; picks = suggestFor(type, W().plan?.settings || workoutDefaults(), taken); }
    seen.push(...picks.map((p) => p.exId));
    return [
      h('p', { class: 'muted small', style: { marginBottom: '12px' } }, `5 picks for ${info.emoji} ${info.label} day. Tap one to add it.`),
      picks.length
        ? h('div', { class: 'ex-list pick-five' }, picks.map((entry) => {
          const ex = byId(entry.exId);
          return h('div', { class: 'ex-row' },
            h('button', { class: 'mini-demo', type: 'button', 'aria-label': `How to do ${ex.name}`, onclick: () => exerciseSheet(entry) }, demo(ex.a, ex.w, 56, { muscle: ex.m, pattern: ex.p })),
            h('button', { class: 'grow pick-main', type: 'button', onclick: () => { onPick(entry); close(); toast(`Added ${ex.name}`); } },
              h('span', { class: 'ex-name' }, ex.name),
              h('span', { class: 'ex-meta' }, `${entry.sets} × ${entry.reps} · ${ex.m}`)),
            h('button', { class: 'icon-btn workout', type: 'button', 'aria-label': `Add ${ex.name}`, onclick: () => { onPick(entry); close(); toast(`Added ${ex.name}`); } }, icon('plus', 18)));
        }))
        : h('p', { class: 'muted' }, 'No more exercises fit this day with your equipment.'),
      h('div', { class: 'btn-row', style: { marginTop: '12px' } },
        h('button', { class: 'btn ghost', type: 'button', onclick: refill }, icon('shuffle', 18), 'Show 5 different'),
        h('button', {
          class: 'btn ghost', type: 'button',
          onclick: () => { close(); pickExercise('Every exercise', (ex) => onPick({ exId: ex.id, sets: 3, reps: ex.timed ? '30-45 sec' : '10-12' })); },
        }, 'See every exercise')),
    ];
  });
}

// ---------- Equipment + scanner ----------
const gearEmojis = (gear) => (gear.length ? gear.map((g) => GEAR_INFO[g]?.emoji).join(' ') : '🙌');
const gearText = (gear) => (gear.length ? gear.map((g) => GEAR_INFO[g]?.label).join(', ') : 'No equipment (bodyweight only)');

function gearChips(gear, onChange) {
  return h('div', { class: 'chips wrap' }, GEAR.map(([k, label, emoji]) => h('button', {
    class: 'chip' + (gear.includes(k) ? ' on' : ''), type: 'button',
    onclick: () => onChange(gear.includes(k) ? gear.filter((x) => x !== k) : [...gear, k]),
  }, `${emoji} ${label}`)));
}

function gearField(s, refill) {
  s.gear = [...gearOf(s)];
  delete s.equipment;
  return h('div', { class: 'field' },
    h('span', { class: 'field-label' }, 'What equipment do you have?'),
    h('button', {
      class: 'btn workout soft block', type: 'button', style: { marginBottom: '10px' },
      onclick: () => scanSheet(s.gear, (g) => { s.gear = g; refill(); }),
    }, icon('camera', 18), 'Scan my equipment'),
    gearChips(s.gear, (g) => { s.gear = g; refill(); }),
    h('div', { class: 'row', style: { gap: '14px', marginTop: '8px' } },
      h('button', { class: 'link-btn', type: 'button', onclick: () => { s.gear = []; refill(); } }, 'Nothing'),
      h('button', { class: 'link-btn', type: 'button', onclick: () => { s.gear = [...ALL_GEAR]; refill(); } }, 'Full gym')),
    h('span', { class: 'hint' }, 'Tap what you have, or scan it with your camera. Workouts only use what you picked.'));
}

// Camera scanner: take photos of your stuff, it ticks what it sees.
function scanSheet(current, onSave) {
  let gear = [...current];
  let shot = null;
  loadModel().catch(() => {}); // start downloading right away
  sheet('Scan equipment', (close, refill) => {
    const run = async (blob) => {
      if (shot?.src) URL.revokeObjectURL(shot.src);
      shot = { src: URL.createObjectURL(blob), busy: true };
      refill();
      try {
        const r = await scanEquipment(blob);
        shot.found = Object.keys(r.found);
        shot.guess = r.guess;
        for (const k of shot.found) if (!gear.includes(k)) gear.push(k);
      } catch (e) {
        shot.error = navigator.onLine ? 'The scanner had a problem. Try again.' : 'The scanner needs internet the first time.';
      }
      shot.busy = false;
      refill();
    };
    let result = null;
    if (shot && !shot.busy) {
      if (shot.error) result = h('div', { class: 'scan-result bad' }, shot.error);
      else if (shot.found.length) result = h('div', { class: 'scan-result good' }, h('b', {}, 'Found: '), shot.found.map((k) => `${GEAR_INFO[k].emoji} ${GEAR_INFO[k].label}`).join(', '), ' ✓');
      else result = h('div', { class: 'scan-result bad' }, h('b', {}, 'Couldn\'t tell what that is. '), 'Try closer up with a plain background, or just tick it below.');
    }
    return [
      !shot && h('p', { class: 'muted small', style: { marginBottom: '12px' } }, 'Take a photo of each piece of equipment you have. One thing per photo works best.'),
      shot && scanPreview(shot.src, shot.busy),
      result,
      h('div', { style: { margin: '12px 0 6px' } }, photoButtons(run)),
      h('div', { class: 'section-label' }, 'Your equipment'),
      gearChips(gear, (g) => { gear = g; refill(); }),
      h('p', { class: 'small muted', style: { margin: '10px 0 14px' } }, 'The scanner knows dumbbells, barbells, benches, pull-up bars and bikes best. Tap anything it missed.'),
      h('button', { class: 'btn workout block', type: 'button', onclick: () => { onSave(gear); close(); } }, `Use this equipment (${gear.length})`),
    ];
  });
}

// New exercises for the days left this week, same day types.
function refreshExercises() {
  const p = W().plan;
  for (let i = todayIndex(); i < 7; i++) if (!dayDone(i)) p.week.days[i].exercises = generateDay(p.week.days[i].type, p.settings);
  save();
}

// ---------- Plan settings ----------
function settingsForm(s, refill) {
  return [
    field('What\'s your goal?', chips(Object.entries(GOALS).map(([k, g]) => [k, g.label]), s.goal, (v) => { s.goal = v; refill(); }, { wrap: true })),
    gearField(s, refill),
    field('How long per workout?', chips([[30, '30 min'], [35, '35 min'], [40, '40 min']], s.minutes, (v) => { s.minutes = v; refill(); }, { wrap: true })),
    field('Workouts per week', chips([[0, '7 (every day)'], [1, '6'], [2, '5'], [3, '4'], [4, '3']], s.restDays, (v) => { s.restDays = v; refill(); }, { wrap: true }),
      'Each day is Legs, Arms or Full body, in a random order every week. Never the same type two days in a row.'),
  ];
}

// Keep your goals (More tab) and workout settings in sync.
const syncGoalsFrom = (s) => { const g = state.profile.goals; g.days = 7 - s.restDays; g.minutes = s.minutes; };
export function workoutDefaults() {
  const g = state.profile.goals;
  return { goal: MAIN_GOALS[mainGoal()].workout, minutes: g.minutes || 35, restDays: 7 - (g.days || 5) };
}
// Called when you save your goals: updates the workout plan to match.
export function applyGoalsToWorkouts() {
  if (!W().plan) return;
  Object.assign(W().plan.settings, workoutDefaults());
  shuffleRestOfWeek();
}

function openSettings() {
  const s = { ...W().plan.settings };
  sheet('Workout settings', (close, refill) => [
    ...settingsForm(s, refill),
    h('button', {
      class: 'btn workout block', type: 'button',
      onclick: () => {
        W().plan.settings = s;
        syncGoalsFrom(s);
        shuffleRestOfWeek();
        close(); app.render(); toast('Updated your week');
      },
    }, 'Save and remake my week'),
  ]);
}

// ---------- Workout timer + session ----------
const elapsedMs = (s) => s.elapsed + (s.since ? Date.now() - s.since : 0);
const fmt = (ms) => {
  const t = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

function startWorkout(dayIdx) {
  ensureWeek();
  const p = W().plan;
  const day = p.week.days[dayIdx];
  unlockAudio();
  W().session = {
    id: uid(),
    type: day.type,
    dayIndex: dayIdx,
    target: p.settings.minutes,
    rest: GOALS[p.settings.goal].rest,
    unit: weightUnit(),
    started: Date.now(),
    elapsed: 0,
    since: Date.now(),
    alerted: false,
    exercises: day.exercises.map((e) => {
      const last = lastSetsFor(e.exId);
      return {
        exId: e.exId,
        target: `${e.sets} × ${e.reps}`,
        sets: Array.from({ length: e.sets }, (_, i) => ({
          weight: last[i]?.weight ?? last[last.length - 1]?.weight ?? '',
          reps: last[i]?.reps ?? '',
          done: false,
        })),
      };
    }),
  };
  save();
  app.render();
  window.scrollTo(0, 0);
}

function lastSetsFor(exId) {
  for (let i = W().history.length - 1; i >= 0; i--) {
    const ex = W().history[i].exercises.find((e) => e.exId === exId);
    if (ex) return ex.sets.filter((s) => s.done);
  }
  return [];
}

let restTimer = null;
let restEnd = 0;
let restBeeped = false;
function startRest(seconds) {
  restEnd = Date.now() + seconds * 1000;
  restBeeped = false;
  clearInterval(restTimer);
  drawRest();
  restTimer = setInterval(drawRest, 250);
}
function stopRest() {
  clearInterval(restTimer);
  restTimer = null;
  document.querySelector('.rest-bar')?.remove();
}
function drawRest() {
  if (!W().session || document.getElementById('view').dataset.tab !== 'workouts') { stopRest(); return; }
  const left = Math.max(0, Math.ceil((restEnd - Date.now()) / 1000));
  let bar = document.querySelector('.rest-bar');
  if (!bar) {
    bar = h('div', { class: 'rest-bar' },
      h('span', { class: 'timer' }),
      h('div', { class: 'row' },
        h('button', { type: 'button', onclick: () => { restEnd += 15000; restBeeped = false; drawRest(); } }, '+15s'),
        h('button', { type: 'button', onclick: stopRest }, 'Skip')));
    document.body.append(bar);
  }
  bar.querySelector('.timer').textContent = left > 0 ? `Rest ${fmt(left * 1000)}` : 'Rest over. Next set!';
  if (left <= 0 && !restBeeped) { restBeeped = true; beep(2, 990); }
  if (left <= 0 && Date.now() - restEnd > 4000) stopRest();
}

function finishWorkout() {
  const s = W().session;
  const doneSets = s.exercises.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0);
  if (!doneSets && !confirm('No sets are checked off. Finish anyway? (No XP without sets.)')) return;
  const p = W().plan;
  const t = todayIndex();
  const scheduledToday = !!p && s.dayIndex === t && p.week.days[t].type !== 'rest' && !dayDone(t);
  W().history.push({
    id: s.id,
    date: dateKey(),
    type: s.type,
    dayName: DAY_TYPES[s.type]?.label || 'Workout',
    minutes: Math.max(1, Math.round(elapsedMs(s) / 60000)),
    unit: s.unit,
    exercises: s.exercises.map((e) => ({ exId: e.exId, sets: e.sets.map((x) => ({ weight: x.weight === '' ? '' : Number(x.weight), reps: x.reps === '' ? '' : Number(x.reps), done: x.done })) })),
  });
  W().session = null;
  stopRest();
  const res = awardWorkout(W().history[W().history.length - 1], { scheduledToday, weekDone: weekCount(), weekGoal: p ? 7 - p.settings.restDays : 0 });
  save();
  app.render();
  if (res.total) xpResultSheet(res);
  else toast('Workout saved');
}

let saveTimer;
const saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); };

function timerBlock(s) {
  const target = s.target * 60000;
  const size = 96;
  const r = ring(0, 1, size, 9, 'timer-ring');
  const big = h('div', { class: 'big timer' });
  const lbl = h('div', { class: 'lbl' });
  r.append(h('div', { class: 'ring-center' }, big, lbl));
  const circle = r.querySelectorAll('circle')[1];
  const c = 2 * Math.PI * ((size - 9) / 2);
  const pauseBtn = h('button', { class: 'btn ghost small', type: 'button' });
  const status = h('div', { class: 'small muted' });

  const update = () => {
    const ms = elapsedMs(s);
    const left = target - ms;
    big.textContent = left >= 0 ? fmt(left) : `+${fmt(-left)}`;
    lbl.textContent = left >= 0 ? 'left' : 'over time';
    circle.setAttribute('stroke-dashoffset', String(c * (1 - Math.min(1, ms / target))));
    r.classList.toggle('over', left < 0);
    pauseBtn.replaceChildren(icon(s.since ? 'pause' : 'play', 16), s.since ? 'Pause' : 'Resume');
    status.textContent = s.since ? `${fmt(ms)} so far · goal ${s.target} min` : 'Paused';
    if (left <= 0 && !s.alerted) {
      s.alerted = true; save();
      beep(3, 660);
      toast('⏰ Time\'s up! Finish your last set.');
    }
  };
  pauseBtn.addEventListener('click', () => {
    unlockAudio();
    if (s.since) { s.elapsed = elapsedMs(s); s.since = null; } else { s.since = Date.now(); }
    save(); update();
  });
  const iv = setInterval(() => { if (!r.isConnected) clearInterval(iv); else update(); }, 500);
  update();
  return h('div', { class: 'timer-card' }, r,
    h('div', { class: 'grow' },
      h('div', { class: 'eyebrow', style: { color: 'var(--workout)' } }, 'Workout timer'),
      status,
      h('div', { class: 'row', style: { marginTop: '8px' } }, pauseBtn)));
}

function renderSession(root) {
  const s = W().session;
  const info = DAY_TYPES[s.type] || DAY_TYPES.full;
  const doneCount = s.exercises.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0);
  const total = s.exercises.reduce((n, e) => n + e.sets.length, 0);

  root.append(
    pageHead(`${info.emoji} ${info.label}`, h('button', { class: 'btn workout small', type: 'button', onclick: finishWorkout }, 'Finish')),
    h('div', { class: 'session-top' }, timerBlock(s)),
    h('div', { class: 'row between small muted', style: { padding: '0 2px' } }, h('span', {}, 'Sets done'), h('span', {}, `${doneCount}/${total}`)),
    h('div', { class: 'bar', style: { color: 'var(--workout)', margin: '6px 0 14px' } }, h('div', { style: { width: `${total ? (doneCount / total) * 100 : 0}%` } })),
  );

  s.exercises.forEach((e, ei) => {
    const ex = byId(e.exId);
    root.append(h('div', { class: 'ex-block' },
      h('div', { class: 'row' },
        h('button', { class: 'mini-demo', type: 'button', 'aria-label': 'Show how', onclick: () => exerciseSheet({ exId: e.exId }) }, demo(ex?.a, ex?.w, 64, { muscle: ex?.m, pattern: ex?.p })),
        h('div', { class: 'grow' },
          h('h3', {}, exName(e.exId)),
          h('div', { class: 'small muted' }, `Goal: ${e.target}`),
          h('button', { class: 'link-btn', type: 'button', onclick: () => exerciseSheet({ exId: e.exId }) }, 'How to do it')),
        h('button', {
          class: 'icon-btn plain', type: 'button', 'aria-label': 'Remove exercise',
          onclick: () => { if (confirm(`Remove ${exName(e.exId)} from this workout?`)) { s.exercises.splice(ei, 1); save(); app.render(); } },
        }, icon('trash', 18))),
      h('div', { class: 'set-row head' }, h('span', { class: 'n' }, 'Set'), h('span', {}, s.unit), h('span', {}, ex?.timed ? 'Secs' : 'Reps'), h('span', {})),
      e.sets.map((set, si) => h('div', { class: 'set-row' + (set.done ? ' done' : '') },
        h('span', { class: 'n' }, si + 1),
        h('input', { class: 'input', type: 'number', inputmode: 'decimal', placeholder: '–', value: set.weight, oninput: (ev) => { set.weight = ev.target.value; saveSoon(); } }),
        h('input', { class: 'input', type: 'number', inputmode: 'numeric', placeholder: '–', value: set.reps, oninput: (ev) => { set.reps = ev.target.value; saveSoon(); } }),
        h('button', {
          class: 'set-check' + (set.done ? ' done' : ''), type: 'button', 'aria-label': 'Done',
          onclick: () => {
            unlockAudio();
            set.done = !set.done;
            save(); app.render();
            if (set.done) startRest(s.rest);
          },
        }, icon('check', 20)))),
      h('div', { class: 'row', style: { marginTop: '10px' } },
        h('button', {
          class: 'btn ghost small', type: 'button',
          onclick: () => { const last = e.sets[e.sets.length - 1]; e.sets.push({ weight: last?.weight ?? '', reps: last?.reps ?? '', done: false }); save(); app.render(); },
        }, icon('plus', 16), 'Add set'),
        e.sets.length > 1 && h('button', { class: 'btn ghost small', type: 'button', onclick: () => { e.sets.pop(); save(); app.render(); } }, 'Remove set'))));
  });

  const addToSession = () => pickFive(s.type, s.exercises, (entry) => {
    const last = lastSetsFor(entry.exId);
    s.exercises.push({
      exId: entry.exId,
      target: `${entry.sets} × ${entry.reps}`,
      sets: Array.from({ length: entry.sets }, (_, i) => ({ weight: last[i]?.weight ?? last[last.length - 1]?.weight ?? '', reps: last[i]?.reps ?? '', done: false })),
    });
    save(); app.render();
    requestAnimationFrame(() => [...document.querySelectorAll('.ex-block')].pop()?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  });

  if (total && doneCount === total) {
    root.append(h('div', { class: 'card all-done' },
      h('div', { class: 'row', style: { gap: '12px' } },
        h('span', { style: { fontSize: '32px' } }, '💪'),
        h('div', { class: 'grow' },
          h('h3', {}, 'All sets done!'),
          h('p', { class: 'small muted' }, 'Got more in you? Add another workout, or tap Finish.'))),
      h('div', { class: 'btn-row', style: { marginTop: '12px' } },
        h('button', { class: 'btn workout', type: 'button', onclick: addToSession }, icon('plus', 18), 'Add a workout'),
        h('button', { class: 'btn ghost', type: 'button', onclick: finishWorkout }, 'Finish'))));
  } else {
    root.append(h('button', {
      class: 'btn workout soft block', type: 'button', style: { marginBottom: '12px' },
      onclick: addToSession,
    }, icon('plus', 18), 'Add a workout'));
  }

  root.append(
    h('button', {
      class: 'btn danger block', type: 'button',
      onclick: () => { if (confirm('Cancel this workout? Nothing will be saved.')) { W().session = null; stopRest(); save(); app.render(); } },
    }, 'Cancel workout'),
  );
}

// ---------- Main screen ----------
function weekCount() {
  return W().plan ? W().history.filter((x) => x.date >= W().plan.week.start).length : 0;
}

function historySheet(entry) {
  sheet(entry.dayName, (close) => [
    h('p', { class: 'muted', style: { marginBottom: '12px' } }, `${prettyDate(entry.date, dateKey())} · ${entry.minutes} min`),
    entry.exercises.map((e) => h('div', { class: 'card', style: { background: 'var(--card-2)', boxShadow: 'none' } },
      h('h3', { style: { fontSize: '16px', marginBottom: '4px' } }, exName(e.exId)),
      e.sets.filter((x) => x.done).length
        ? e.sets.filter((x) => x.done).map((x, i) => h('div', { class: 'small muted' }, `Set ${i + 1}: ${x.weight !== '' ? `${x.weight} ${entry.unit} × ` : ''}${x.reps !== '' ? x.reps : '?'}`))
        : h('div', { class: 'small muted' }, 'Skipped'))),
    h('button', {
      class: 'btn danger block', type: 'button',
      onclick: () => {
        if (!confirm('Delete this workout from history?')) return;
        W().history = W().history.filter((x) => x.id !== entry.id);
        save(); close(); app.render();
      },
    }, 'Delete from history'),
  ]);
}

function renderSetup(root) {
  const s = { ...workoutDefaults(), gear: [] };
  const box = h('div', { class: 'card' });
  const fill = () => box.replaceChildren(
    h('div', { style: { textAlign: 'center', padding: '6px 0 14px' } },
      h('div', { style: { fontSize: '40px' } }, '🗓️'),
      h('h3', { style: { fontSize: '20px', marginTop: '4px' } }, 'Make your weekly plan'),
      h('p', { class: 'muted small', style: { marginTop: '4px' } }, 'Every day gets a different workout type, picked at random each week.')),
    ...settingsForm(s, fill),
    h('button', {
      class: 'btn workout block', type: 'button',
      onclick: () => { W().plan = { settings: s, week: null, created: dateKey() }; syncGoalsFrom(s); newWeek(); save(); app.render(); toast('Your week is ready'); },
    }, 'Make my week'));
  fill();
  root.append(box);
}

function weekStrip(sel) {
  const t = todayIndex();
  return h('div', { class: 'week-strip' }, W().plan.week.days.map((d, i) => {
    const info = DAY_TYPES[d.type];
    return h('button', {
      class: 'wday' + (i === sel ? ' on' : '') + (i === t ? ' today' : '') + (dayDone(i) ? ' done' : '') + (d.type === 'rest' ? ' rest' : ''),
      type: 'button',
      onclick: () => { selectedDay = i; app.render(); },
    },
    h('span', { class: 'wd' }, DAY_NAMES[i]),
    h('span', { class: 'we' }, dayDone(i) ? '✅' : info.emoji),
    h('span', { class: 'wl' }, d.type === 'full' ? 'Full' : info.label));
  }));
}

function render(root) {
  if (W().session) { renderSession(root); return; }
  root.append(pageHead('Workouts', W().plan && h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Workout settings', onclick: openSettings }, icon('more', 20))));
  if (!W().plan) { renderSetup(root); return; }
  ensureWeek();

  const p = W().plan;
  const t = todayIndex();
  const sel = selectedDay ?? t;
  const day = p.week.days[sel];
  const info = DAY_TYPES[day.type];
  const isToday = sel === t;
  const rest = GOALS[p.settings.goal].rest;
  const mins = estimateMinutes(day.exercises, rest);
  const dateLabel = isToday ? 'Today' : keyToDate(dayKey(sel)).toLocaleDateString(undefined, { weekday: 'long' });

  root.append(
    rankCard(),
    h('div', { class: 'row between', style: { margin: '0 4px 8px' } },
      h('div', { class: 'section-label', style: { margin: 0 } }, 'This week'),
      h('span', { class: 'small muted' }, `${weekCount()} done`)),
    weekStrip(sel),
  );

  const card = h('div', { class: 'card day-card' },
    h('div', { class: 'eyebrow', style: { color: 'var(--workout)' } }, dateLabel, dayDone(sel) ? ' · done ✅' : ''),
    h('div', { class: 'row between', style: { alignItems: 'flex-start' } },
      h('div', {},
        h('h3', { style: { fontSize: '24px', margin: '2px 0' } }, `${info.emoji} ${info.label}`),
        h('p', { class: 'muted small' }, info.sub))),
  );

  if (day.type === 'rest') {
    card.append(h('p', { class: 'small', style: { marginTop: '12px' } }, 'Feeling good? Turn it into a workout below.'));
    root.append(card);
  } else {
    card.append(
      h('div', { class: 'ex-list' }, day.exercises.map((e) => {
        const ex = byId(e.exId);
        return h('button', { class: 'ex-row', type: 'button', onclick: () => exerciseSheet(e, { editable: true, list: day.exercises }) },
          h('span', { class: 'mini-demo' }, demo(ex.a, ex.w, 56, { muscle: ex.m, pattern: ex.p })),
          h('span', { class: 'grow' }, h('span', { class: 'ex-name' }, ex.name), h('span', { class: 'ex-meta' }, `${e.sets} × ${e.reps} · ${ex.m}`)),
          icon('right', 18));
      })),
      h('div', { class: 'row', style: { marginTop: '10px', gap: '8px', flexWrap: 'wrap' } },
        h('button', {
          class: 'btn ghost small', type: 'button',
          onclick: () => { day.exercises = generateDay(day.type, p.settings); save(); app.render(); toast('New exercises'); },
        }, icon('shuffle', 16), 'New exercises'),
        h('button', {
          class: 'btn ghost small', type: 'button',
          onclick: () => pickFive(day.type, day.exercises, (entry) => { day.exercises.push(entry); save(); app.render(); }),
        }, icon('plus', 16), 'Add')),
      h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Tap an exercise to see how to do it.'),
    );
    root.append(card);

    // Timer card with the Start button
    const r = ring(0, 1, 96, 9, 'timer-ring');
    r.append(h('div', { class: 'ring-center' }, h('div', { class: 'big timer' }, `${p.settings.minutes}:00`), h('div', { class: 'lbl' }, 'minutes')));
    root.append(h('div', { class: 'card timer-card' }, r,
      h('div', { class: 'grow' },
        h('div', { class: 'eyebrow', style: { color: 'var(--workout)' } }, 'Workout timer'),
        h('div', { class: 'small muted', style: { margin: '2px 0 10px' } }, `${day.exercises.length} exercises · about ${mins} min`),
        h('button', { class: 'btn workout block', type: 'button', onclick: () => startWorkout(sel) }, icon('play', 18), isToday ? 'Start workout' : `Start ${info.label} now`))));
  }

  const gear = gearOf(p.settings);
  root.append(h('div', { class: 'card gear-card' },
    h('div', { class: 'grow', style: { minWidth: 0 } },
      h('div', { class: 'eyebrow', style: { color: 'var(--workout)' } }, 'Your equipment'),
      h('div', { class: 'gear-emojis' }, gearEmojis(gear)),
      h('div', { class: 'small muted' }, gearText(gear))),
    h('button', {
      class: 'btn workout soft small', type: 'button',
      onclick: () => scanSheet(gear, (g) => {
        p.settings.gear = g; delete p.settings.equipment;
        refreshExercises(); app.render(); toast('Workouts updated for your equipment');
      }),
    }, icon('camera', 16), 'Scan')));

  root.append(
    h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap', marginBottom: '6px' } },
      h('span', { class: 'small muted', style: { marginRight: 'auto' } }, 'Change this day:'),
      chips([...TRAIN_TYPES, 'rest'].filter((k) => k !== day.type).map((k) => [k, `${DAY_TYPES[k].emoji} ${DAY_TYPES[k].label}`]), null, (v) => {
        p.week.days[sel] = { type: v, exercises: generateDay(v, p.settings) }; save(); app.render();
      }, { wrap: true })),
    h('button', {
      class: 'btn workout soft block', type: 'button', style: { margin: '12px 0 4px' },
      onclick: () => { shuffleRestOfWeek(); selectedDay = null; app.render(); toast('Shuffled the rest of your week'); },
    }, icon('shuffle', 18), 'Shuffle the rest of my week'),
    h('p', { class: 'small muted', style: { textAlign: 'center', margin: '4px 0 0' } }, 'A new random week starts every Monday.'),
  );

  if (W().history.length) {
    root.append(h('div', { class: 'section-label' }, 'History'),
      h('div', { class: 'list' }, W().history.slice(-15).reverse().map((x) => {
        const sets = x.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
        return h('button', { class: 'list-item', type: 'button', onclick: () => historySheet(x) },
          h('span', { style: { fontSize: '22px' } }, DAY_TYPES[x.type]?.emoji || '🏋️'),
          h('div', { class: 'grow' }, h('div', { class: 'title' }, x.dayName), h('div', { class: 'meta' }, `${x.minutes} min · ${sets} sets`)),
          h('span', { class: 'end' }, prettyDate(x.date, dateKey())));
      })));
  }
}

// Used by the Today tab.
export function todayWorkout() {
  if (!W().plan) return null;
  ensureWeek();
  const i = todayIndex();
  const day = W().plan.week.days[i];
  return {
    day, info: DAY_TYPES[day.type], index: i,
    minutes: W().plan.settings.minutes,
    inProgress: !!W().session,
    doneToday: dayDone(i),
    weekCount: weekCount(),
  };
}
export function startToday() { startWorkout(todayIndex()); }

export default { id: 'workouts', label: 'Workouts', icon: 'dumbbell', render };
