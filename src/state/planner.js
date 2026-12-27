// "Plan my week": one person's details, their table's allergies and budget, and their shop's prices.
import { bill } from '../domain/basket.js';
import { clashes, shelf } from '../domain/catalog.js';
import { blocks, forYou, isReferred } from '../domain/fit.js';
import { SIDE_VEG, foodsIn, shoppingFor, vegGap } from '../domain/meals.js';
import { FILL, groupsIn, pickMeals } from '../domain/plan.js';
import { GROUPS } from '../data/rules.js';
import { find } from '../domain/catalog.js';
import { actions, adjustOf, dish, dishes, me, servingsOf, storeOf, table } from './store.js';

const mates = (s) => table(s).members.map((id) => s.people.find((p) => p.id === id));
export const tableBudget = (s) => mates(s).reduce((sum, p) => sum + p.budget, 0);

/** What someone set themselves wins. Otherwise fill half the plate for diabetes or a vegetable goal. */
export function planAdjust(s, d) {
  const p = me(s), own = s.adjust[`${s.me}:${d.id}`], a = adjustOf(s, d.id);
  if (own || !(p.condition === 'diabetes' || p.goal === 'veg')) return a;
  const g = vegGap(d, a), items = shelf(storeOf(s)), asian = ['Filipino', 'East Asian', 'Thai'].includes(d.c);
  const sides = (asian ? SIDE_VEG : ['repolyo', ...SIDE_VEG]).filter((v) => !clashes(v, p).length && items.some((i) => i.id === v && i.price && !i.out));
  return g && sides.length ? { ...a, veg: { id: sides[0], g } } : a;
}

/** Puts these meals and everything they need into the basket, next to what's already planned. */
export function withMeals(s, ids, extras = []) {
  const items = shelf(storeOf(s)), t = table(s);
  const old = Object.entries(t.meals).filter(([id]) => !ids.includes(id)).map(([id, n]) => ({ d: dish(s, id), servings: n, a: adjustOf(s, id) })).filter((m) => m.d);
  const added = ids.map((id) => { const d = dish(s, id); return { d, servings: servingsOf(s, id), a: planAdjust(s, d) }; });
  let next = s;
  for (const m of added) next = actions.addMeal(actions.adjustMeal(next, m.d.id, m.a), m.d.id, []);
  for (const id of extras) if (!table(next).basket[id]) next = actions.add(next, id);
  if (!added.length) return next;
  for (const l of shoppingFor([...old, ...added], items)) { const have = table(next).basket[l.id]?.qty ?? 0; if (have < l.packs) next = actions.add(next, l.id, l.packs - have); }
  return next;
}
export function priceOf(s, ids, extras = []) {
  const store = storeOf(s), b = bill(table(withMeals(s, ids, extras)), shelf(store), store?.deals);
  return { total: b.total, gaps: b.gaps, unpriced: b.lines.filter((l) => l.state === 'unpriced').map((l) => l.item) };
}
export function makePlan(s, { size = 5, keep = [], skip = [] } = {}) {
  const p = me(s);
  if (isReferred(p)) return null;
  const items = shelf(storeOf(s)), out = new Set(items.filter((i) => i.out).map((i) => i.id)), planned = Object.keys(table(s).meals);
  const others = mates(s).filter((x) => x.id !== p.id);
  const ranked = forYou(dishes(s), p, (d) => planAdjust(s, d))
    .filter((d) => !planned.includes(d.id) && !foodsIn(d).some((f) => out.has(f)) && !others.some((o) => blocks(d, o).length));
  const ids = pickMeals({ ranked, keep, skip, size, budget: tableBudget(s), price: (list) => priceOf(s, list) });
  return { size, skip, ids, extras: ids.length ? fillGroups(s, ids) : [] };
}
/** The food groups this plan and basket cover, out of seven. */
export const coverage = (s, ids, extras) => groupsIn(ids.map((id) => { const d = dish(s, id); return { d, a: planAdjust(s, d) }; }), [...extras, ...Object.keys(table(s).basket)]);
/** One affordable item for each food group the meals miss, if everyone at the table can have it. */
function fillGroups(s, ids) {
  const items = shelf(storeOf(s)), extras = [];
  for (const g of Object.keys(GROUPS)) {
    if (coverage(s, ids, extras).includes(g)) continue;
    const pick = FILL[g].find((id) => { const i = find(items, id); return i.price && !i.out && !mates(s).some((p) => clashes(id, p).length || (g === 'meat' && p.avoid.length)) && priceOf(s, ids, [...extras, id]).total <= tableBudget(s); });
    if (pick) extras.push(pick);
  }
  return extras;
}
/** Trades one meal for the next best. When every other meal has been seen, it starts over. */
export function swapMeal(s, id) {
  const { size, ids, skip } = s.plan, at = ids.indexOf(id), keep = ids.filter((x) => x !== id);
  const attempt = (skips) => makePlan(s, { size: ids.length, keep, skip: skips }).ids.find((x) => !keep.includes(x));
  const seen = [...skip, id], fresh = attempt(seen), pick = fresh ?? attempt([id]);
  if (!pick) return s.plan;
  const next = [...keep.slice(0, at), pick, ...keep.slice(at)];
  return { size, skip: fresh ? seen : [id], ids: next, extras: fillGroups(s, next) };
}
