// Ranks and XP for workouts.
// Finish workouts to earn XP and level up. Skip scheduled workout days and you lose XP,
// so your level (and rank) can go back down.
import { state, save, dateKey, addDays } from './store.js';

// ---------- Ranks ----------
export const RANKS = [
  { id: 'E', level: 1, title: 'Rookie', color: '#9aa4b8' },
  { id: 'D', level: 5, title: 'Regular', color: '#2fe07a' },
  { id: 'C', level: 10, title: 'Athlete', color: '#3b9bff' },
  { id: 'B', level: 18, title: 'Elite', color: '#b25cff' },
  { id: 'A', level: 28, title: 'Champion', color: '#ff3d5a' },
  { id: 'S', level: 40, title: 'Legend', color: '#ffc531' },
];

// XP needed to reach a level: 0, 100, 300, 600, 1000... (each level needs 100 more than the last)
export const xpForLevel = (lvl) => 50 * lvl * (lvl - 1);
export function levelFromXp(xp) {
  let l = 1;
  while (xpForLevel(l + 1) <= xp) l++;
  return l;
}
export const rankForLevel = (lvl) => [...RANKS].reverse().find((r) => lvl >= r.level);

// XP amounts
export const XP = {
  workout: 100, // finishing a workout
  perSet: 8, // each set checked off
  allSets: 50, // every set done
  scheduled: 40, // did the workout planned for today
  pr: 25, // new personal best on an exercise (max 4 per workout)
  weekGoal: 150, // hit your workouts-per-week goal
  missedDay: -75, // skipped a scheduled workout day
  idleWeek: -200, // a whole week with no workouts
};

const X = () => {
  const w = state.workouts;
  w.rank ||= { xp: 0, streak: 0, bestStreak: 0, log: [], checkedThrough: null, best: {}, seen: null };
  return w.rank;
};

export function rankInfo() {
  const r = X();
  const level = levelFromXp(r.xp);
  const rank = rankForLevel(level);
  const next = RANKS[RANKS.indexOf(rank) + 1] || null;
  const from = xpForLevel(level), to = xpForLevel(level + 1);
  return {
    xp: r.xp, level, rank, next, streak: r.streak, bestStreak: r.bestStreak,
    levelPct: ((r.xp - from) / (to - from)) * 100, toNextLevel: to - r.xp,
    toNextRank: next ? xpForLevel(next.level) - r.xp : 0,
  };
}

function addLog(amount, reason, date = dateKey()) {
  const r = X();
  r.log.push({ date, amount, reason });
  if (r.log.length > 120) r.log.splice(0, r.log.length - 120);
}

// ---------- Earning XP ----------
// A number for "how good was this set", to spot personal bests.
const setScore = (s) => (Number(s.weight) > 0 ? Number(s.weight) * (1 + (Number(s.reps) || 0) / 30) : Number(s.reps) || 0);

// Call right after a workout is added to history. Returns what you earned.
export function awardWorkout(entry, { scheduledToday, weekDone, weekGoal }) {
  const r = X();
  const before = rankInfo();
  const sets = entry.exercises.flatMap((e) => e.sets);
  const done = sets.filter((s) => s.done).length;
  const lines = [];
  if (!done) return { lines, total: 0, before, after: before };

  lines.push(['Workout finished', XP.workout]);
  lines.push([`${done} set${done === 1 ? '' : 's'} done`, done * XP.perSet]);
  if (done === sets.length) lines.push(['Every set done', XP.allSets]);
  if (scheduledToday) lines.push(['Did today\'s planned workout', XP.scheduled]);

  // Personal bests
  let prs = 0;
  for (const e of entry.exercises) {
    const best = Math.max(0, ...e.sets.filter((s) => s.done).map(setScore));
    if (!best) continue;
    const old = r.best[e.exId];
    if (old != null && best > old) prs++;
    if (old == null || best > old) r.best[e.exId] = best;
  }
  if (prs) lines.push([`${prs} new personal best${prs === 1 ? '' : 's'}`, Math.min(prs, 4) * XP.pr]);

  // Streak (planned workout days in a row; rest days don't break it)
  if (scheduledToday) { r.streak += 1; r.bestStreak = Math.max(r.bestStreak, r.streak); }
  const base = lines.reduce((n, [, v]) => n + v, 0);
  const streakPct = Math.min(r.streak, 5) * 10;
  if (scheduledToday && r.streak > 1) lines.push([`🔥 ${r.streak}-day streak (+${streakPct}%)`, Math.round((base * streakPct) / 100)]);

  if (weekGoal && weekDone === weekGoal) lines.push([`Weekly goal: ${weekGoal} workouts`, XP.weekGoal]);

  const total = lines.reduce((n, [, v]) => n + v, 0);
  r.xp += total;
  addLog(total, `${entry.dayName} workout`);
  save();
  return { lines, total, before, after: rankInfo() };
}

// ---------- Losing XP ----------
// Checks the days since you last opened the app. Must run before a new week replaces the old one.
// Returns the penalties it applied (to show you).
export function checkMissedDays() {
  const r = X();
  const w = state.workouts;
  const today = dateKey();
  const yesterday = addDays(today, -1);
  if (!w.plan) return [];
  if (!r.checkedThrough) { r.checkedThrough = yesterday; save(); return []; } // starting fresh: no penalties for the past
  if (r.checkedThrough >= yesterday) return [];

  const before = rankInfo();
  const done = new Set(w.history.map((x) => x.date));
  const week = w.plan.week;
  const created = w.plan.created || '0000-00-00';
  const out = [];
  let idle = 0;
  for (let d = addDays(r.checkedThrough, 1); d <= yesterday; d = addDays(d, 1)) {
    idle = done.has(d) ? 0 : idle + 1;
    if (d < created) continue;
    const i = week ? Math.round((new Date(d) - new Date(week.start)) / 86400000) : -1;
    if (i >= 0 && i < 7) {
      const type = week.days[i].type;
      if (type !== 'rest' && !done.has(d)) {
        out.push({ date: d, amount: XP.missedDay, reason: `Skipped ${type === 'full' ? 'Full body' : type[0].toUpperCase() + type.slice(1)} day` });
        r.streak = 0;
      }
    } else if (idle >= 7 && idle % 7 === 0) {
      // No schedule saved for this day (app wasn't opened): a full week with no workouts
      out.push({ date: d, amount: XP.idleWeek, reason: 'A whole week with no workouts' });
      r.streak = 0;
    }
  }
  for (const p of out) { r.xp = Math.max(0, r.xp + p.amount); addLog(p.amount, p.reason, p.date); }
  r.checkedThrough = yesterday;
  save();
  return out.length ? [{ before, after: rankInfo(), list: out }] : [];
}

// The newest XP changes, newest first.
export const xpLog = () => [...X().log].reverse();
