import { CONDITIONS } from '../data/rules.js';
import { FOODS } from '../data/foods.js';
import { buildBasket, safeSubstitutes } from '../domain/basket.js';
import { followsPlateMethod, portionFor } from '../domain/portions.js';
import { nutritionOf } from '../domain/nutrition.js';
import { blockers, GOAL_LABELS, isReferred, plannedMembers, reasonsFor } from '../domain/recommend.js';
import { button, esc, food, peso, reasonList, select, sourceLink } from './dom.js';
import { basketInput, mealName, recipeNow, storeOf } from './household.js';
import { plate } from './plate.js';

export function dietitianView(s) {
  if (!s.shared) return '<section class="leaf"><div class="wrap head"><div><h1>Nothing is shared with you</h1><p>The household turned sharing off, so their meals and health details are hidden.</p></div></div></section>';
  const h = s.household, ids = Object.keys(s.plan), b = buildBasket(basketInput(s));
  const left = ids.filter((id) => !s.reviews[id]).length;
  const diabetic = plannedMembers(h.members).filter((m) => m.condition === 'diabetes');
  return `<section class="leaf"><div class="wrap head"><div><h1>${left ? `${left} meal${left > 1 ? 's' : ''} to check` : 'All meals checked'}</h1><p>${peso(b.total)} basket on a ${peso(h.budget)} budget. You see the food they will really buy.</p>
      <p class="fine">Simulated for this demo. No real dietitian has reviewed these meals.</p></div></div></section>
    <section class="band"><h2>Who this is for</h2><div class="people">${h.members.map((m) => `<article class="person"><h3>${esc(m.name)}</h3><p>${esc(CONDITIONS[m.condition].label === 'None' ? 'No condition listed' : CONDITIONS[m.condition].label)} · ${esc(GOAL_LABELS[m.goal])}${m.allergies.length ? ` · Allergic to ${esc(m.allergies.join(', '))}` : ''}</p>${m.condition !== 'none' ? `<div class="rule ${CONDITIONS[m.condition].mode}"><b>${isReferred(m) ? 'Needs your plan' : 'Rule the app applied'}</b> ${esc(CONDITIONS[m.condition].rule)}${sourceLink(CONDITIONS[m.condition].source)}</div>` : ''}</article>`).join('')}</div>
      ${diabetic.map((m) => carbs(s, m, ids)).join('')}</section>
    ${ids.map((id, i) => meal(s, id, i)).join('')}`;
}

function carbs(s, m, ids) {
  const rows = ids.map((id) => [mealName(s, id), Math.round(nutritionOf(portionFor(recipeNow(s, id), m)).carbs)]);
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return `<h3>Carbs in each of ${esc(m.name)}'s meals</h3><p>Eating about the same amount at each meal can help.${sourceLink('cdcPlan')}</p><div class="bars">${rows.map(([n, g]) => `<div><span>${esc(n)}</span><i style="width:${(g / max) * 60}%"></i><b>${g} g</b></div>`).join('')}</div>`;
}

function meal(s, id, i) {
  const recipe = recipeNow(s, id), h = s.household, people = plannedMembers(h.members), items = storeOf(s).items;
  const options = Object.keys(recipe.items).filter((f) => FOODS[f].part !== 'flavor').flatMap((f) => safeSubstitutes(f, recipe, h, items).map((to) => [`${f}>${to}`, `${food(f)} to ${food(to).toLowerCase()}`]));
  const issues = blockers(recipe, h), done = s.reviews[id];
  return `<section class="band ${i % 2 ? '' : 'soft'}"><div class="split review"><div class="plates small">${people.map((m) => { const p = portionFor(recipe, m); return `<figure>${plate(p, `${esc(m.name)}'s plate`)}<figcaption><b>${esc(m.name)}</b>${m.condition === 'diabetes' ? (followsPlateMethod(p) ? ' Fits the plate method' : ' Does not fit the plate method') : ''}</figcaption></figure>`; }).join('')}</div>
    <div><h2>${esc(mealName(s, id))}</h2>${issues.length ? `<div class="miss"><b>Check this first</b>${reasonList(issues)}</div>` : ''}
      ${reasonList(reasonsFor(recipe, h).filter((r) => r.source))}
      <label for="sw-${id}">Swap an ingredient</label>${select(`sw-${id}`, 'dietSwap', [id], [['', options.length ? 'Choose a swap that suits everyone' : 'No safe swap in this store'], ...options], '')}
      <form data-submit="review" data-args='["${id}"]'><label for="nt-${id}">Note to the household</label><textarea id="nt-${id}" name="note" rows="2" maxlength="280">${esc(done?.note ?? '')}</textarea>
      <div class="row"><button class="btn main">${done ? 'Update review' : 'Approve meal'}</button>${done ? '<span class="tag ok">Reviewed (simulated)</span>' : ''}${done ? button('unreview', [id], 'Withdraw', 'quiet') : ''}</div></form></div></div></section>`;
}
