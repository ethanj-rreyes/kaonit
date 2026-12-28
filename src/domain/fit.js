// Whether a meal fits one person, and why. Order: allergies, foods they avoid, their triggers, their condition, then goals.
import { ALLERGENS, allergensOf } from '../data/items.js';
import { CONDITIONS, RICE_EXCHANGE, PLATE, SODIUM_DAY, TRIGGERS } from '../data/rules.js';
import { needsDoctor } from './care.js';
import { foodsIn, mains, percents, serving, shares } from './meals.js';

export const isTeen = (p) => p.age === '13';
export const isReferred = (p) => CONDITIONS[p.condition].mode === 'refer';
export const GOALS = { none: 'No goal', protein: 'More protein', veg: 'More vegetables', fiber: 'More fiber', salt: 'Less salt' };
export const AVOID = { pork: 'Pork', meat: 'Meat and poultry', fish: 'Fish and seafood' };
const AVOIDS = { pork: ['Pork'], meat: ['Pork', 'Chicken'], fish: ['Fish'] };
const SEA = ['fish', 'shellfish'];

export const mealAllergens = (d) => [...new Set([...foodsIn(d).flatMap(allergensOf), ...(d.al ?? [])])];

/** Reasons to keep a meal off someone's list. */
export function blocks(d, p) {
  const out = [];
  const hit = mealAllergens(d).filter((a) => p.allergies.includes(a));
  if (hit.length) out.push(`Contains ${hit.map((a) => ALLERGENS[a].toLowerCase()).join(' and ')}`);
  const kinds = mains(d);
  for (const a of p.avoid) {
    if (AVOIDS[a].some((k) => kinds.includes(k)) || (a === 'fish' && mealAllergens(d).some((x) => SEA.includes(x)))) out.push(`Has ${AVOID[a].toLowerCase()}, which you avoid`);
  }
  if (p.condition === 'gerd') {
    for (const t of p.triggers) {
      const T = TRIGGERS[t];
      if (T.foods ? foodsIn(d).some((f) => T.foods.includes(f)) : d[t]) out.push(`Has a trigger you picked: ${T.label.toLowerCase()}`);
    }
  }
  return out;
}

/** Equipment a dish needs that this person doesn’t have. */
export const lacks = (d, p) => (d.needs ?? []).filter((k) => !p.kitchen.includes(k));

/** Carbs as rice exchanges, to the nearest half. */
export const riceExchanges = (carbs) => Math.round((carbs / RICE_EXCHANGE) * 2) / 2;
export const exchangeText = (carbs) => { const x = riceExchanges(carbs); return `${x} rice exchange${x === 1 ? '' : 's'}`; };

/** Notes for this person. tone: good | watch. Each health note carries its source. */
export function notes(d, p, a) {
  const out = [], n = serving(d, a), [veg, , carb] = shares(d, a), pc = percents([veg, 1 - veg - carb, carb]);
  if (isReferred(p)) return out;
  if (p.condition === 'diabetes') {
    if (carb <= PLATE.carb + 0.02) out.push({ tone: 'good', text: `Carbs are ${pc[2]}% of the plate, about the quarter Pinggang Pinoy suggests`, source: 'plate' });
    else if (needsDoctor(p)) out.push({ tone: 'watch', text: `Carbs are ${pc[2]}% of the plate. Ask your doctor before you eat fewer`, doctor: true });
    else out.push({ tone: 'watch', text: `Carbs are ${pc[2]}% of the plate. Pinggang Pinoy suggests about a quarter`, source: 'plate', fix: true });
    if (veg < PLATE.veg - 0.02) out.push({ tone: 'watch', text: `Vegetables are ${pc[0]}% of the plate. Pinggang Pinoy suggests half, with fruit`, source: 'plate', fix: true });
    out.push({ tone: 'good', text: `About ${Math.round(n.carbs)} g of carbs a serving, close to ${exchangeText(n.carbs)}`, source: 'fel' });
  }
  if (p.condition === 'bp' || p.goal === 'salt') {
    if (n.sodium == null) out.push({ tone: 'watch', text: 'This recipe doesn’t list its salt. Go easy on patis, toyo and salt', source: 'bp' });
    else out.push({ tone: n.sodium > SODIUM_DAY / 3 ? 'watch' : 'good', text: `${Math.round(n.sodium)} mg of sodium, from a daily limit of ${SODIUM_DAY.toLocaleString('en-PH')} mg`, source: 'bp' });
  }
  if (p.condition === 'gerd' && p.triggers.length) out.push({ tone: 'good', text: 'Leaves out the triggers you picked', source: p.triggers.some((t) => TRIGGERS[t].named) ? 'gerd' : null });
  if (p.goal === 'protein') out.push({ tone: 'good', text: `${Math.round(n.protein)} g of protein a serving` });
  if (p.goal === 'fiber') out.push(n.fiber == null ? { tone: 'watch', text: 'This recipe doesn’t list its fiber' } : { tone: 'good', text: `${Math.round(n.fiber)} g of fiber a serving` });
  if (p.condition !== 'diabetes') {
    if (veg >= PLATE.veg - 0.02) out.push({ tone: 'good', text: 'Vegetables fill half the plate' });
    else if (p.goal === 'veg') out.push({ tone: 'watch', text: `Vegetables are ${pc[0]}% of the plate`, fix: true });
  }
  const lack = lacks(d, p);
  if (lack.length) out.push({ tone: 'watch', text: `Needs ${lack.map((k) => (k === 'oven' ? 'an oven' : 'a stove')).join(' and ')}, which you don’t have` });
  if (d.time) out.push(d.time <= p.time ? { tone: 'good', text: `${d.time} minutes, within your ${p.time}` } : { tone: 'watch', text: `${d.time} minutes, longer than your ${p.time}` });
  return out;
}

const RANK = {
  protein: (d, a) => serving(d, a).protein, veg: (d, a) => shares(d, a)[0], fiber: (d, a) => serving(d, a).fiber ?? -1,
  salt: (d, a) => -(serving(d, a).sodium ?? 9999), none: (d, a) => shares(d, a)[0],
};
/** Best matches first. Someone with diabetes sees the meals closest to Pinggang Pinoy first.
 *  For high blood pressure, only meals that list their salt. */
export function forYou(dishes, p, adjust) {
  if (isReferred(p)) return [];
  const score = p.condition === 'diabetes' && !needsDoctor(p) ? (d) => { const s = shares(d, adjust(d)); return -Math.abs(s[2] - PLATE.carb) - Math.max(0, PLATE.veg - s[0]); }
    : p.condition === 'bp' ? (d) => RANK.salt(d, adjust(d)) : (d) => RANK[p.condition === 'diabetes' ? 'veg' : p.goal](d, adjust(d));
  return dishes.filter((d) => !blocks(d, p).length && (p.condition !== 'bp' || serving(d, adjust(d)).sodium != null) && (!d.time || d.time <= p.time) && !lacks(d, p).length).sort((x, y) => score(y) - score(x));
}

export const MEAL_SORTS = {
  '': { label: 'A to Z', by: (x, y) => x.name.localeCompare(y.name) },
  protein: { label: 'Most protein', by: (x, y, a) => serving(y, a(y)).protein - serving(x, a(x)).protein },
  veg: { label: 'Most vegetables', by: (x, y, a) => shares(y, a(y))[0] - shares(x, a(x))[0] },
  time: { label: 'Quickest', by: (x, y) => (x.time ?? 999) - (y.time ?? 999) },
};
export const CHIPS = {
  protein: { label: '25 g+ protein', test: (d, a) => serving(d, a).protein >= 25 },
  veg: { label: 'Half vegetables', test: (d, a) => shares(d, a)[0] >= PLATE.veg - 0.02 },
  quick: { label: '40 min or less', test: (d) => !!d.time && d.time <= 40 },
};
export function searchMeals(dishes, { q = '', cuisine = 'All', main = '', sort = '', chips = [] }, adjust, nameOf = (x) => x) {
  const text = q.trim().toLowerCase();
  return dishes.filter((d) => (!text || [d.name, d.c, ...mains(d), ...foodsIn(d).map(nameOf)].join(' ').toLowerCase().includes(text))
    && (cuisine === 'All' || (cuisine === 'Yours' ? d.own : d.c === cuisine)) && (!main || mains(d).includes(main))
    && chips.every((c) => CHIPS[c].test(d, adjust(d)))).sort((x, y) => MEAL_SORTS[sort].by(x, y, adjust));
}
