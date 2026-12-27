// What a dietitian sees after someone asks. Only the person who asked shares health details.
import { CONDITIONS } from '../data/rules.js';
import { FOODS } from '../data/foods.js';
import { buildBasket, safeSubstitutes } from '../domain/basket.js';
import { portionFor } from '../domain/portions.js';
import { nutritionOf } from '../domain/nutrition.js';
import { blockers, GOAL_LABELS, plannedMembers, reasonsFor } from '../domain/recommend.js';
import { esc, food, peso, reasonList, select, sourceLink } from './dom.js';
import { icon } from './icons.js';
import { basketInput, mealName, recipeNow, storeOf } from './household.js';
import { comparePlates } from './plate.js';

export function dietitianView(s) {
  if (!s.consult) return '<section class="band empty"><h1>No open questions</h1><p>People ask only when they want a second opinion. Their plan appears here with the question.</p></section>';
  const h = s.household, ids = Object.keys(s.plan), asker = h.members.find((m) => m.id === s.consult.by), c = CONDITIONS[asker.condition];
  const facts = [asker.condition === 'none' ? 'No condition listed' : c.label, GOAL_LABELS[asker.goal], asker.allergies.length && `Allergic to ${asker.allergies.join(', ')}`].filter(Boolean);
  const others = h.members.length - 1;
  return `<section class="band split even"><div><h1>${esc(asker.name)} asks</h1><p class="question">${esc(s.consult.question)}</p>
      <form data-submit="reply" data-args="[]"><label for="reply">Your reply</label><textarea id="reply" name="reply" rows="3" maxlength="400" required>${esc(s.consult.reply)}</textarea><button class="btn main">${s.consult.reply ? 'Update reply' : 'Send reply'}</button></form>
      <p class="fine">Simulated for this demo. No real dietitian is replying.</p></div>
    <div><h2>About ${esc(asker.name)}</h2><ul class="list">${facts.map((f) => `<li>${esc(f)}</li>`).join('')}<li>${ids.length ? `${peso(buildBasket(basketInput(s)).total)} basket on a ${peso(h.budget)} budget` : 'No meals planned yet'}</li></ul>
      ${asker.condition === 'none' ? '' : `<p class="note"><b>${c.mode === 'refer' ? 'The app made no plan for this' : 'Rule the app applied'}</b>${esc(c.rule)}${sourceLink(c.source)}</p>`}
      ${others ? `<p class="status">${icon('lock', 16)}Shares meals with ${others} other${others > 1 ? 's' : ''}, whose health details are not shown</p>` : ''}
      ${asker.condition === 'diabetes' && ids.length ? carbs(s, asker, ids) : ''}</div></section>
    ${ids.map((id) => meal(s, id, asker)).join('')}`;
}

function carbs(s, m, ids) {
  const rows = ids.map((id) => [mealName(s, id), Math.round(nutritionOf(portionFor(recipeNow(s, id), m)).carbs)]);
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return `<h3>Carbs per meal</h3><p>About the same amount at each meal can help.${sourceLink('cdcPlan')}</p><div class="bars">${rows.map(([n, g]) => `<div><span>${esc(n)}</span><b>${g} g</b><i style="width:${(g / max) * 100}%"></i></div>`).join('')}</div>`;
}

function meal(s, id, asker) {
  const recipe = recipeNow(s, id), h = s.household, items = storeOf(s).items, done = s.reviews[id];
  const theirs = (r) => !r.who || r.who === asker.id;
  const issues = blockers(recipe, h).filter(theirs), reasons = reasonsFor(recipe, h).filter((r) => r.source && theirs(r));
  const options = Object.keys(recipe.items).filter((f) => FOODS[f].part !== 'flavor').flatMap((f) => safeSubstitutes(f, recipe, h, items).map((to) => [`${f}>${to}`, `${food(f)} to ${food(to).toLowerCase()}`]));
  return `<section class="band split even"><div><h2>${esc(mealName(s, id))}</h2>${comparePlates(recipe, plannedMembers(h.members), asker.condition === 'diabetes' ? asker.id : null)}</div>
    <div>${issues.length ? `<div class="miss"><h3>${icon('triangle-alert')}Look at this first</h3>${reasonList(issues)}</div>` : ''}
      ${reasonList(reasons)}
      <label for="sw-${id}">Swap an ingredient in their plan</label>${select(`sw-${id}`, 'dietSwap', [id], [['', options.length ? 'Choose a swap that suits everyone' : 'No safe swap in this store'], ...options], '')}
      <form data-submit="review" data-args='["${id}"]'><label for="nt-${id}">Note on this meal, optional</label><textarea id="nt-${id}" name="note" rows="2" maxlength="280">${esc(done?.note ?? '')}</textarea>
      <div class="row"><button class="btn">${done ? 'Update note' : 'Mark as okay'}</button>${done ? `<button type="button" class="link" data-act="unreview" data-args='["${id}"]'>Undo</button>` : ''}</div>${done ? `<p class="status">${icon('check', 16)}Marked okay (simulated)</p>` : ''}</form></div></section>`;
}
