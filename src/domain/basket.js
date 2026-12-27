// From planned meals to a priced store basket.
import { FOODS } from '../data/foods.js';
import { SUBSTITUTES } from '../data/recipes.js';
import { applySwaps, portionFor } from './portions.js';
import { blockers, plannedMembers } from './recommend.js';

/** Grams to buy: undo cooking weight, then add the peel and bones USDA counts as waste. */
export const toBuy = (food, grams) => (grams * FOODS[food].buy) / (1 - FOODS[food].refuse / 100);

/** One cooking of a dish for everyone the app may plan for, as { food: grams to buy }. */
export function needsForMeal(recipe, members) {
  const need = {};
  for (const m of plannedMembers(members)) {
    for (const [f, g] of Object.entries(portionFor(recipe, m))) need[f] = (need[f] ?? 0) + toBuy(f, g);
  }
  return need;
}

/** plan: { recipeId: times cooked } */
export function needsForPlan(plan, recipes, members, swaps = {}) {
  const need = {};
  for (const [id, times] of Object.entries(plan)) {
    const recipe = applySwaps(recipes.find((r) => r.id === id), swaps[id]);
    for (const [f, g] of Object.entries(needsForMeal(recipe, members))) need[f] = (need[f] ?? 0) + g * times;
  }
  return need;
}

/** Cheapest way to cover `grams` of a food with whole packs, or null when the store has none. */
export function pickItem(food, grams, items) {
  let best = null;
  for (const it of items) {
    if (it.food !== food || !it.stock) continue;
    const packs = Math.max(1, Math.ceil(grams / it.pack - 1e-9));
    const cost = packs * it.price;
    if (!best || cost < best.cost) best = { item: it, packs, cost };
  }
  return best;
}

/** have: foods already at home. bundles: { recipeId: pesos off }. */
export function buildBasket({ plan, recipes, members, swaps = {}, items, have = [], bundles = {} }) {
  const lines = Object.entries(needsForPlan(plan, recipes, members, swaps)).map(([food, grams]) => {
    if (have.includes(food)) return { food, grams, status: 'have', cost: 0 };
    const pick = pickItem(food, grams, items);
    return pick ? { food, grams, status: 'ok', ...pick } : { food, grams, status: 'missing', cost: 0 };
  });
  const subtotal = lines.reduce((s, l) => s + l.cost, 0);
  const discount = Math.min(subtotal, Object.entries(plan).reduce((s, [id, times]) => s + (bundles[id] ?? 0) * times, 0));
  return { lines, subtotal, discount, total: subtotal - discount, missing: lines.filter((l) => l.status === 'missing') };
}

/** Value of the ingredients used per person, for comparing dishes. Null if something is not sold. */
export function costPerPerson(recipe, members, items) {
  const people = plannedMembers(members).length;
  if (!people) return null;
  let sum = 0;
  for (const [f, g] of Object.entries(needsForMeal(recipe, members))) {
    const rates = items.filter((i) => i.food === f && i.stock).map((i) => i.price / i.pack);
    if (!rates.length) return null;
    sum += Math.min(...rates) * g;
  }
  return sum / people;
}

/** Substitutes that are in stock and still suit everyone in the household. */
export function safeSubstitutes(food, recipe, household, items) {
  return (SUBSTITUTES[food] ?? []).filter((s) =>
    items.some((i) => i.food === s && i.stock) && !blockers(applySwaps(recipe, { [food]: s }), household).length);
}

/** Protein swaps that lower the whole basket's total while still suiting everyone. */
export function cheaperSwaps(input, household, minSaving = 10) {
  const now = buildBasket(input);
  const out = [];
  for (const id of Object.keys(input.plan)) {
    const recipe = applySwaps(input.recipes.find((r) => r.id === id), input.swaps?.[id]);
    for (const food of Object.keys(recipe.items).filter((f) => FOODS[f].part === 'protein')) {
      for (const to of safeSubstitutes(food, recipe, household, input.items)) {
        const swaps = { ...input.swaps, [id]: addSwap(input.swaps?.[id], food, to) };
        const next = buildBasket({ ...input, swaps });
        const saving = now.total - next.total;
        if (saving >= minSaving && next.missing.length <= now.missing.length) out.push({ id, from: food, to, saving });
      }
    }
  }
  return out.sort((a, b) => b.saving - a.saving);
}

/** Records a swap against the original ingredient, so swapping twice does not chain. */
export function addSwap(existing = {}, from, to) {
  const next = { ...existing };
  const originals = Object.keys(next).filter((k) => next[k] === from);
  for (const o of originals.length ? originals : [from]) {
    if (o === to) delete next[o]; else next[o] = to;
  }
  return next;
}
