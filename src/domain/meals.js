// Plates, nutrition and shopping amounts for a recipe. Works the same for our recipes and a person's own.
import { FOODS, RICE, RECORDS, SALE } from '../data/foods.js';
import { STAPLES } from '../data/items.js';
import { find, packGrams } from './catalog.js';

export const RICE_CUP = 158; // grams, USDA record 20445
export const DEFAULT_ADJUST = { rice: 1, veg: null };

const edible = (d, id) => (d.own ? d.g[id] : d.g[id][0] / d.sv);
const market = (d, id) => (d.own ? d.g[id] : d.g[id][1] / d.sv);
export const foodsIn = (d) => Object.keys(d.g);
export const riceOf = (d, a = DEFAULT_ADJUST) => (d.r ? a.rice : 0);

export function grams(d, a = DEFAULT_ADJUST) {
  const t = { veg: 0, protein: 0, carb: 0 };
  for (const id of foodsIn(d)) { const p = FOODS[id]?.p; if (p in t) t[p] += edible(d, id); }
  for (const [p, g] of Object.entries(d.x ?? {})) t[p] += g / d.sv;
  t.carb += RICE_CUP * riceOf(d, a);
  if (a.veg) t.veg += a.veg.g;
  return t;
}
/** Share of the plate by weight, as [vegetables, protein, carbs]. An estimate of the space on a plate. */
export function shares(d, a) {
  const t = grams(d, a), all = t.veg + t.protein + t.carb || 1;
  return [t.veg / all, t.protein / all, t.carb / all];
}
export function percents(s) {
  const p = s.map((x) => Math.round(x * 100));
  if (p[0] + p[1] + p[2] > 0) p[p.indexOf(Math.max(...p))] += 100 - p[0] - p[1] - p[2];
  return p;
}

/** One serving: kcal, protein, carbs, fat, fiber, sodium, plus printed extras. Null means the recipe doesn't list it. */
export function serving(d, a = DEFAULT_ADJUST) {
  let n;
  if (d.own) {
    const t = Array(7).fill(0);
    for (const id of foodsIn(d)) FOODS[id].n.forEach((v, i) => { t[i] += ((v ?? 0) * d.g[id]) / 100; });
    n = { kcal: t[0], protein: t[1], carbs: t[2], fat: t[5], fiber: t[4], sodium: t[6] };
  } else {
    const extra = (name) => d.e.find((x) => x[0] === name)?.[1] ?? null;
    n = { kcal: d.n[0], protein: d.n[1], carbs: d.n[2], fat: d.n[3], fiber: extra('Fiber'), sodium: extra('Sodium') };
  }
  const add = (v, k) => {
    if (!v) return;
    n.kcal += v[0] * k; n.protein += v[1] * k; n.carbs += v[2] * k; n.fat += v[5] * k;
    if (n.fiber != null) n.fiber += (v[4] ?? 0) * k;
    if (n.sodium != null) n.sodium += (v[6] ?? 0) * k;
  };
  add(RICE, riceOf(d, a));
  if (a.veg) add(RECORDS[SALE[a.veg.id]].n, a.veg.g / 100);
  return n;
}

export const KIND = { breast: 'Chicken', chicken: 'Chicken', drumstick: 'Chicken', pork: 'Pork', pigue: 'Pork', porkliver: 'Pork', bangus: 'Fish', tilapia: 'Fish', salmon: 'Fish', s2: 'Fish', tofu: 'Beans and tofu', monggo: 'Beans and tofu', kidney: 'Beans and tofu', blackbeans: 'Beans and tofu', egg: 'Eggs' };
/** An own recipe is filed under the protein it has most of. */
export function mains(d) {
  if (d.m) return d.m;
  const top = foodsIn(d).filter((id) => KIND[id]).sort((x, y) => d.g[y] - d.g[x])[0];
  return top ? [KIND[top]] : [];
}

export const SIDE_VEG = ['pechay', 'repolyo', 'okra', 'bagbeans', 'broccoli', 'pechayb'];
/** Grams of a side vegetable that brings the plate to half vegetables, up to 200 g. */
export function vegGap(d, a = DEFAULT_ADJUST) {
  const t = grams(d, { ...a, veg: null });
  const gap = t.protein + t.carb - t.veg;
  return gap <= 0 ? 0 : Math.min(200, Math.ceil(gap / 10) * 10);
}

/** Whole packs for this many servings. Staples are left out: most kitchens have them. */
export const shopping = (d, servings, items, a = DEFAULT_ADJUST) => shoppingFor([{ d, servings, a }], items);
/** The same for several meals. Amounts are added up before rounding to packs, so two meals can share one pack. */
export function shoppingFor(meals, items) {
  const need = new Map(), add = (id, g) => need.set(id, (need.get(id) ?? 0) + g);
  for (const { d, servings, a = DEFAULT_ADJUST } of meals) {
    for (const id of foodsIn(d)) if (!STAPLES.includes(id)) add(id, market(d, id) * servings);
    if (a.veg) add(a.veg.id, a.veg.g * servings);
  }
  return [...need].map(([id, g]) => {
    const item = find(items, id), pack = packGrams(item);
    return { id, item, packs: pack ? Math.max(1, Math.ceil(g / pack - 1e-9)) : 1 };
  });
}
export const costOf = (lines) => lines.reduce((s, l) => s + (l.item.price || 0) * l.packs, 0);
/** Cost of what one serving uses, not whole packs. `exact` is false if something has no price. */
export function servingCost(d, items, a = DEFAULT_ADJUST) {
  let sum = 0, exact = true;
  const add = (id, g) => { const i = find(items, id), pack = packGrams(i); if (pack && i.price) sum += (i.price / pack) * g; else exact = false; };
  foodsIn(d).forEach((id) => add(id, market(d, id)));
  if (riceOf(d, a)) add('rice', (RICE_CUP * riceOf(d, a)) / 3); // cooked rice weighs about three times dry
  if (a.veg) add(a.veg.id, a.veg.g);
  return { sum, exact };
}
