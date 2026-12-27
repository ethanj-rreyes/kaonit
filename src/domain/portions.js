// Turns a recipe into one person's plate. Pure functions, no UI.
import { FOODS } from '../data/foods.js';

export const RICE_USUAL = 160;   // grams cooked, about one cup
const ACTIVE = 1.2;              // app setting, not a medical rule
const MAX_VEG_SCALE = 2;         // beyond this the dish stops being the same dish

export function applySwaps(recipe, swaps = {}) {
  const items = {};
  for (const [food, grams] of Object.entries(recipe.items)) {
    const f = swaps[food] ?? food;
    items[f] = (items[f] ?? 0) + grams;
  }
  return { ...recipe, items };
}

export function gramsByPart(items) {
  const sum = { veg: 0, protein: 0, carb: 0, flavor: 0 };
  for (const [food, g] of Object.entries(items)) sum[FOODS[food].part] += g;
  return sum;
}

/** Share of the plate by weight, seasonings left out. An estimate of plate space. */
export function plateShares(items) {
  const { veg, protein, carb } = gramsByPart(items);
  const total = veg + protein + carb;
  return { veg: veg / total, protein: protein / total, carb: carb / total };
}

/** CDC plate method: at least half vegetables, at most a quarter carbs (2 points of rounding allowed). */
export function followsPlateMethod(items) {
  const s = plateShares(items);
  return s.veg >= 0.48 && s.carb <= 0.27;
}

const scaleParts = (items, factors) =>
  Object.fromEntries(Object.entries(items).map(([f, g]) => [f, Math.round(g * (factors[FOODS[f].part] ?? 1))]));

export function portionFor(recipe, member) {
  if (member.condition === 'diabetes') return platePortion(recipe);
  const k = member.activity === 'active' ? ACTIVE : 1;
  const items = scaleParts(recipe.items, { protein: k, carb: k });
  if (recipe.rice === 'side') items.rice = Math.round(RICE_USUAL * k);
  return items;
}

function platePortion(recipe) {
  const { veg, protein, carb } = gramsByPart(recipe.items);
  const scale = Math.min(MAX_VEG_SCALE, Math.max(1, (2 * protein) / veg));
  const items = scaleParts(recipe.items, { veg: scale });
  if (recipe.rice === 'side') {
    const room = Math.min(RICE_USUAL, protein - carb);
    const rice = Math.max(0, Math.floor(room / 5) * 5);
    if (rice) items.rice = rice;
  }
  return items;
}
