import { CONDITIONS } from '../data/rules.js';
import { FOODS } from '../data/foods.js';
import { buildBasket, safeSubstitutes } from '../domain/basket.js';
import { portionFor } from '../domain/portions.js';
import { nutritionOf } from '../domain/nutrition.js';
import { blockers, GOAL_LABELS, isReferred, plannedMembers, reasonsFor } from '../domain/recommend.js';
import { esc, food, peso, plural, reasonList, select, sourceLink } from './dom.js';
import { icon } from './icons.js';
import { basketInput, mealName, recipeNow, storeOf } from './household.js';
import { comparePlates } from './plate.js';

const SIMULATED = '<p class="fine">Simulated for this demo. No real dietitian has reviewed these meals.</p>';

export function dietitianView(s) {
  if (!s.shared) return '<section class="band empty"><h1>Nothing shared</h1><p>The household turned sharing off, so their meals and health details are hidden from you.</p></section>';
  const h = s.household, ids = Object.keys(s.plan), left = ids.filter((id) => !s.reviews[id]).length;
  const title = !ids.length ? 'No meals planned yet' : left ? `${plural(left, 'meal')} to check` : 'All meals checked';
  return `<section class="band"><h1>${title}</h1><p>${ids.length ? `A ${peso(buildBasket(basketInput(s)).total)} basket on a ${peso(h.budget)} budget. This is the food they plan to buy.` : 'Meals appear here when the household adds them to the week.'}</p>${SIMULATED}</section>
    <section class="band"><h2>People</h2><ul class="list">${h.members.map(personRow).join('')}</ul>
      ${ids.length ? plannedMembers(h.members).filter((m) => m.condition === 'diabetes').map((m) => carbs(s, m, ids)).join('') : ''}</section>
    ${ids.map((id) => meal(s, id)).join('')}`;
}

function personRow(m) {
  const c = CONDITIONS[m.condition];
  const facts = [m.condition === 'none' ? 'No condition listed' : c.label, GOAL_LABELS[m.goal], m.allergies.length && `Allergic to ${m.allergies.join(', ')}`].filter(Boolean).join('. ');
  return `<li><span><b>${esc(m.name)}</b><small>${esc(facts)}.</small>${m.condition === 'none' ? '' : `<small>${isReferred(m) ? 'Needs your plan. ' : ''}${esc(c.rule)}${sourceLink(c.source)}</small>`}</span></li>`;
}

function carbs(s, m, ids) {
  const rows = ids.map((id) => [mealName(s, id), Math.round(nutritionOf(portionFor(recipeNow(s, id), m)).carbs)]);
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return `<h3>${esc(m.name)}'s carbs per meal</h3><p>About the same amount at each meal can help.${sourceLink('cdcPlan')}</p><div class="bars">${rows.map(([n, g]) => `<div><span>${esc(n)}</span><b>${g} g</b><i style="width:${(g / max) * 100}%"></i></div>`).join('')}</div>`;
}

function meal(s, id) {
  const recipe = recipeNow(s, id), h = s.household, items = storeOf(s).items, issues = blockers(recipe, h), done = s.reviews[id];
  const options = Object.keys(recipe.items).filter((f) => FOODS[f].part !== 'flavor').flatMap((f) => safeSubstitutes(f, recipe, h, items).map((to) => [`${f}>${to}`, `${food(f)} to ${food(to).toLowerCase()}`]));
  return `<section class="band split even"><div><h2>${esc(mealName(s, id))}</h2>${comparePlates(recipe, plannedMembers(h.members), true)}</div>
    <div>${issues.length ? `<div class="miss"><h3>${icon('triangle-alert')}Check first</h3>${reasonList(issues)}</div>` : ''}
      ${reasonList(reasonsFor(recipe, h).filter((r) => r.source))}
      <label for="sw-${id}">Swap an ingredient</label>${select(`sw-${id}`, 'dietSwap', [id], [['', options.length ? 'Choose a swap that suits everyone' : 'No safe swap in this store'], ...options], '')}
      <form data-submit="review" data-args='["${id}"]'><label for="nt-${id}">Note to the household</label><textarea id="nt-${id}" name="note" rows="2" maxlength="280">${esc(done?.note ?? '')}</textarea>
      <div class="row"><button class="btn ${done ? '' : 'main'}">${done ? 'Update note' : 'Approve meal'}</button>${done ? `<button type="button" class="link" data-act="unreview" data-args='["${id}"]'>Withdraw approval</button>` : ''}</div>${done ? `<p class="status">${icon('check', 16)}Approved (simulated)</p>` : ''}</form></div></section>`;
}
