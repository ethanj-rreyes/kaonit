// The everyday side of the Nutrition Care Process (ADIME). The app gathers and compares.
// Naming a nutrition problem and setting personal targets stays with a dietitian.
import { GROUPS, PLATE, SODIUM_DAY } from '../data/rules.js';
import { week } from './diary.js';

export const MIN_MEALS = 3; // fewer than this is too little to call a pattern
export const MEAL_SODIUM = SODIUM_DAY / 3;

/** Eating fewer carbs on insulin or some diabetes medicines can cause low blood sugar, so a doctor has to agree first. */
export const needsDoctor = (p) => p.condition === 'diabetes' && p.medicine !== 'no' && !p.carbsOk;

/** The food groups this person can eat, given their allergies and what they avoid. */
export function groupsFor(p) {
  const no = [p.allergies.includes('egg') && 'egg', p.allergies.includes('milk') && 'milk', p.avoid.includes('meat') && p.avoid.includes('fish') && 'meat'];
  return Object.keys(GROUPS).filter((g) => !no.includes(g));
}

/** What to compare each week: where someone is now, and what the guide suggests. */
export function measures(w, p) {
  const can = groupsFor(p), have = can.filter((g) => w.all.some((e) => e.groups?.includes(g)));
  const out = [
    { id: 'veg', label: 'Vegetables on your plate', now: w.percent[0], goal: PLATE.veg * 100, unit: '%', source: 'plate', met: w.plate[0] >= PLATE.veg - 0.02 },
    { id: 'groups', label: 'Food groups', now: have.length, goal: can.length, unit: '', source: 'groups', met: have.length === can.length, missing: can.filter((g) => !have.includes(g)) },
  ];
  if (p.condition === 'diabetes') out.push({ id: 'carb', label: 'Rice and carbs on your plate', now: w.percent[2], goal: PLATE.carb * 100, unit: '%', max: true, source: 'plate', met: w.plate[2] <= PLATE.carb + 0.02, doctor: needsDoctor(p) });
  if (p.condition === 'bp') { const v = w.average.sodium.value; out.push({ id: 'salt', label: 'Sodium in a meal', now: v == null ? null : Math.round(v), goal: MEAL_SODIUM, unit: ' mg', max: true, source: 'bp', met: v != null && v <= MEAL_SODIUM }); }
  return out;
}
/** Saved when someone adds a plan, so later weeks have something to compare with. */
export function baseline(log, p, now = Date.now()) {
  const w = week(log, p.id, now);
  return { at: now, before: w && w.meals.length >= MIN_MEALS ? Object.fromEntries(measures(w, p).map((m) => [m.id, m.now])) : {}, check: null };
}
/** Only the meals eaten since the plan started. */
export const since = (log, p, start, now = Date.now()) => week(log.filter((e) => e.at >= start.at), p.id, now);
