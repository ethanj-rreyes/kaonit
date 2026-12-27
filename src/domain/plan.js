// Fills a week with meals: the best matches first, with variety, inside the budget.
import { mains } from './meals.js';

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
      const score = 1 - i / ranked.length - 0.35 * same - 0.12 * cuisine - 0.5 * Math.max(0, cost / share - 1) - 0.1 * (next.gaps - now.gaps);
      return [{ id: d.id, next, score }];
    });
    if (!options.length) break;
    const best = options.reduce((x, y) => (y.score > x.score ? y : x));
    out.push(best.id); now = best.next;
  }
  return out;
}
