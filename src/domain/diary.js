// What someone has eaten: one entry per meal, with the numbers saved as they were that day.
import { grams, percents, serving } from './meals.js';

export const DAY = 86400000;
export const entry = (d, by, a, at) => ({ id: `${by}-${d.id}-${at}`, by, meal: d.id, name: d.name, at, g: grams(d, a), n: serving(d, a) });

/** The last seven days for one person. A nutrient is averaged only over meals that list it. */
export function week(log, by, now = Date.now()) {
  const meals = log.filter((e) => e.by === by && e.at > now - 7 * DAY && e.at <= now).sort((x, y) => y.at - x.at);
  if (!meals.length) return null;
  const sum = (k) => meals.reduce((t, e) => t + e.g[k], 0), all = sum('veg') + sum('protein') + sum('carb') || 1;
  const plate = [sum('veg') / all, sum('protein') / all, sum('carb') / all];
  const average = Object.fromEntries(['kcal', 'protein', 'carbs', 'fat', 'fiber', 'sodium'].map((k) => {
    const listed = meals.filter((e) => e.n[k] != null);
    return [k, { value: listed.length ? listed.reduce((t, e) => t + e.n[k], 0) / listed.length : null, of: listed.length }];
  }));
  return { meals, plate, percent: percents(plate), average };
}
