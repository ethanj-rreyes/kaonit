// Decides which meals suit a household, and says why. Order of priority:
// allergies, then health conditions, then lifestyle, then goals. Budget is handled in basket.js.
import { FOODS } from '../data/foods.js';
import { CONDITIONS, TRIGGERS } from '../data/rules.js';
import { applySwaps, followsPlateMethod, plateShares, portionFor } from './portions.js';
import { nutritionOf } from './nutrition.js';

export const isReferred = (m) => CONDITIONS[m.condition].mode === 'refer';
/** People the app may plan for. Referred members wait for a dietitian. */
export const plannedMembers = (members) => members.filter((m) => !isReferred(m));

const labels = (foods) => foods.map((f) => FOODS[f].label.replace(/ \(.*/, '')).join(', ');
const pct = (x) => `${Math.round(x * 100)}%`;

/** Reasons a dish is unsafe or unsuitable. Reasons tied to one person carry `who` so the UI can keep them private. */
export function blockers(recipe, household) {
  const out = [];
  const foods = Object.keys(recipe.items);
  for (const m of plannedMembers(household.members)) {
    const hit = foods.filter((f) => FOODS[f].allergens.some((a) => m.allergies.includes(a)));
    if (hit.length) out.push({ who: m.id, kind: 'allergy', text: `Contains ${labels(hit)}, which is on ${m.name}'s allergy list` });
    if (m.condition === 'diabetes' && !followsPlateMethod(portionFor(recipe, m))) {
      out.push({ who: m.id, kind: 'condition', source: 'cdcPlan', text: 'Cannot be portioned to the plate method: too much of the dish is carb food' });
    }
    if (m.condition === 'gerd') {
      for (const t of m.triggers ?? []) {
        const found = foods.filter((f) => TRIGGERS[t].foods.includes(f));
        if (found.length) out.push({ who: m.id, kind: 'condition', source: 'niddkGerd', text: `Has a trigger ${m.name} picked: ${labels(found)}` });
      }
    }
  }
  if (recipe.minutes > household.maxMinutes) out.push({ who: null, kind: 'lifestyle', text: `Takes ${recipe.minutes} minutes, over your ${household.maxMinutes}-minute limit` });
  if (!recipe.tools.some((t) => household.tools.includes(t))) out.push({ who: null, kind: 'lifestyle', text: `Needs a ${recipe.tools.join(' or ')}` });
  return out;
}

const GOALS = {
  protein: { label: 'More protein', value: (n) => n.protein, say: (n) => `${Math.round(n.protein)} g protein` },
  fiber: { label: 'More fiber', value: (n) => n.fiber, say: (n) => `${n.gaps.fiber ? 'at least ' : ''}${Math.round(n.fiber)} g fiber` },
  sodium: { label: 'Less salt', value: (n) => -n.sodium, say: (n) => `${Math.round(n.sodium)} mg sodium` },
};
export const GOAL_LABELS = { none: 'No specific goal', ...Object.fromEntries(Object.entries(GOALS).map(([k, g]) => [k, g.label])) };

export function reasonsFor(recipe, household) {
  const out = [];
  const tool = recipe.tools.find((t) => household.tools.includes(t));
  if (tool) out.push({ who: null, text: `Ready in ${recipe.minutes} minutes with your ${tool}` });
  for (const m of plannedMembers(household.members)) {
    const items = portionFor(recipe, m);
    const n = nutritionOf(items);
    if (GOALS[m.goal]) out.push({ who: m.id, source: 'usda', text: `${GOALS[m.goal].say(n)} in ${m.name}'s serving, for the goal "${GOALS[m.goal].label.toLowerCase()}"` });
    if (m.condition === 'diabetes') {
      const s = plateShares(items);
      out.push({ who: m.id, source: 'cdcPlan', text: `Vegetables fill about ${pct(s.veg)} of ${m.name}'s plate, protein ${pct(s.protein)} and carb foods ${pct(s.carb)}, following the plate method` });
      out.push({ who: m.id, source: 'usda', text: `About ${Math.round(n.carbs)} g carbs in ${m.name}'s serving` });
    }
    if (m.condition === 'gerd') {
      const picked = (m.triggers ?? []).map((t) => TRIGGERS[t].label.toLowerCase());
      if (picked.length) out.push({ who: m.id, source: 'niddkGerd', text: `Leaves out ${m.name}'s triggers: ${picked.join('; ')}` });
    }
  }
  return out;
}

/** Splits recipes into ones that suit everyone and ones left out, best goal match first. */
export function recommend(recipes, household, swaps = {}) {
  const shown = [], hidden = [];
  for (const base of recipes) {
    const recipe = applySwaps(base, swaps[base.id]);
    const why = blockers(recipe, household);
    if (why.length) hidden.push({ recipe, blockers: why });
    else shown.push({ recipe, reasons: reasonsFor(recipe, household), score: 0 });
  }
  for (const m of plannedMembers(household.members)) {
    const goal = GOALS[m.goal];
    if (!goal) continue;
    const vals = shown.map((s) => goal.value(nutritionOf(portionFor(s.recipe, m))));
    const lo = Math.min(...vals), span = Math.max(...vals) - lo || 1;
    shown.forEach((s, i) => { s.score += (vals[i] - lo) / span; });
  }
  shown.sort((a, b) => b.score - a.score || a.recipe.minutes - b.recipe.minutes);
  return { shown, hidden };
}

/** What `viewerId` may read: shared reasons plus their own. Another person's health reason becomes a neutral line. */
export function visibleTo(viewerId, entries) {
  const seen = entries.filter((e) => !e.who || e.who === viewerId);
  if (seen.length < entries.length) seen.push({ who: null, text: 'Checked against everyone at the table', neutral: true });
  return seen;
}
