import { FOODS } from '../data/foods.js';

const KEYS = ['kcal', 'protein', 'fat', 'carbs', 'fiber', 'sodium'];

/** Totals for a set of { food: grams }. `gaps` lists foods with no published value, so the UI can say "at least". */
export function nutritionOf(items) {
  const total = Object.fromEntries(KEYS.map((k) => [k, 0]));
  const gaps = {};
  for (const [food, grams] of Object.entries(items)) {
    for (const k of KEYS) {
      const v = FOODS[food].per100[k];
      if (v === null) (gaps[k] ??= []).push(food);
      else total[k] += (v * grams) / 100;
    }
  }
  return { ...total, gaps };
}
