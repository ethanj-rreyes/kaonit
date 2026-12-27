// Fills a week with meals: the best matches first, with variety, inside the budget.
// Philippine recipes (DOST-FNRI) get a head start.
import { FOODS } from '../data/foods.js';
import { GROUPS } from '../data/rules.js';
import { foodsIn, mains, riceOf } from './meals.js';

const MEAT = ['chicken', 'breast', 'drumstick', 'pork', 'pigue', 'porkliver', 'bangus', 'tilapia', 'salmon', 's1', 's2', 's3', 's4', 'c1', 'c2', 'c3', 'c4'];
const BEANS = ['tofu', 'monggo', 'kidney', 'blackbeans'], MILK = ['mozzarella', 'm1', 'm2', 'm3'];
/** Which of the seven food groups an ingredient or product counts toward, or null for seasonings. */
export const groupOf = (id) => (['banana', 'papaya', 'mango', 'watermelon', 'pineapple', 'apple', 'avocado'].includes(id) ? 'fruit'
  : MEAT.includes(id) ? 'meat' : id === 'egg' ? 'egg' : BEANS.includes(id) ? 'beans' : MILK.includes(id) ? 'milk'
    : { veg: 'veg', carb: 'carb' }[FOODS[id]?.p] ?? null);
/** Food groups in these meals, plus anything else in the basket. Milk stirred into a sauce doesn't count. */
export function groupsIn(meals, extra = []) {
  const got = new Set([...meals.flatMap(({ d, a }) => [...foodsIn(d).map(groupOf), riceOf(d, a) ? 'carb' : null, a?.veg ? 'veg' : null]), ...extra.map(groupOf)]);
  return Object.keys(GROUPS).filter((g) => got.has(g));
}
/** Cheap ways to fill a missing group, in the order we'd offer them. */
export const FILL = { fruit: ['papaya', 'banana', 'watermelon'], egg: ['egg'], beans: ['monggo', 'tofu'], milk: ['m1', 'm2'], veg: ['pechay', 'repolyo'], meat: ['tilapia', 'breast'], carb: ['rice'] };

/**
 * ranked: meals that suit the person, best match first. keep: ids already in the plan.
 * price(ids): what the whole basket costs with those meals, as { total, gaps }.
 * Returns up to `size` ids. Fewer means nothing else suits them or fits the budget.
 */
export function pickMeals({ ranked, keep = [], skip = [], size, budget, price }) {
  const byId = Object.fromEntries(ranked.map((d) => [d.id, d])), out = keep.filter((id) => byId[id]);
  let now = price(out);
  while (out.length < size) {
    const share = Math.max(1, (budget - now.total) / (size - out.length));
    const chosen = out.map((id) => byId[id]);
    const options = ranked.flatMap((d, i) => {
      if (out.includes(d.id) || skip.includes(d.id)) return [];
      const next = price([...out, d.id]), cost = next.total - now.total;
      if (next.total > budget) return [];
      const same = chosen.filter((c) => mains(c)[0] === mains(d)[0]).length, cuisine = chosen.filter((c) => c.c === d.c).length;
      const score = 1 - i / ranked.length - 0.35 * same - 0.12 * cuisine - 0.5 * Math.max(0, cost / share - 1) - 0.1 * (next.gaps - now.gaps) + (d.src === 'DOST-FNRI' ? 0.3 : 0);
      return [{ id: d.id, next, score }];
    });
    if (!options.length) break;
    const best = options.reduce((x, y) => (y.score > x.score ? y : x));
    out.push(best.id); now = best.next;
  }
  return out;
}
