// Plan my week: a set of meals that already fits, and what it was planned around.
import { KITCHEN } from '../data/recipes.js';
import { ALLERGENS } from '../data/items.js';
import { CONDITIONS, GROUPS } from '../data/rules.js';
import { AVOID, GOALS } from '../domain/fit.js';
import { percents, serving, shares } from '../domain/meals.js';
import { shelf, find } from '../domain/catalog.js';
import { coverage, planAdjust, priceOf, tableBudget } from '../state/planner.js';
import { dish, me, storeOf, table } from '../state/store.js';
import { I, icon } from './icons.js';
import { count, esc, list, source, whole } from './html.js';
import { plate } from './plate.js';
import { needsDoctor } from '../domain/care.js';

export const doctorNote = '<div class="note"><b>Rice stays at one cup for now</b><br>Eating fewer carbs on diabetes medicine can make your blood sugar too low. Ask your doctor first.<div class="links"><button class="link" data-do="doctorok">My doctor agreed</button></div></div>';

const SOURCE = { diabetes: 'plate', bp: 'bp', gerd: 'gerd' };
function fact(p, d, a) {
  const n = serving(d, a);
  if (p.condition === 'bp' || p.goal === 'salt') return n.sodium == null ? 'salt not listed' : `${Math.round(n.sodium)} mg sodium`;
  if (p.condition !== 'diabetes' && p.goal === 'protein') return `${Math.round(n.protein)} g protein`;
  if (p.condition !== 'diabetes' && p.goal === 'fiber') return n.fiber == null ? 'fiber not listed' : `${Math.round(n.fiber)} g fiber`;
  return `${percents(shares(d, a))[0]}% vegetables`;
}
export function planView(s) {
  const p = me(s), { ids, size, extras = [] } = s.plan, have = coverage(s, ids, extras), items = shelf(storeOf(s)), t = table(s), store = storeOf(s), before = priceOf(s, []), after = priceOf(s, ids, extras), left = tableBudget(s) - after.total, people = t.members.length;
  const around = [
    p.condition !== 'none' && ['Health', `${CONDITIONS[p.condition].label}${SOURCE[p.condition] ? `. ${source(SOURCE[p.condition])}` : ''}`],
    p.goal !== 'none' && ['Goal', GOALS[p.goal]],
    ['Allergies', p.allergies.length ? list(p.allergies.map((a) => ALLERGENS[a])) : 'None'],
    p.avoid.length && ['Leaves out', list(p.avoid.map((a) => AVOID[a]))],
    ['Cooking time', `Up to ${p.time} minutes`],
    ['Kitchen', p.kitchen.map((k) => KITCHEN[k]).join(', ') || 'Nothing chosen'],
    ['Budget', `${whole(tableBudget(s))} a week${people > 1 ? ` for ${people} people` : ''}`],
    ['Prices', store ? `${esc(store.name)} (sample store)` : 'Metro Manila market and SRP'],
  ].filter(Boolean);
  return `<div class="top"><button type="button" class="bk" data-do="back">${icon(I.left, 20)}All meals</button><h1>${ids.length ? `${count(ids.length, 'meal')}, picked for you` : 'Nothing fits right now'}</h1>
${ids.length ? `<p>${whole(after.total - before.total)} for ${count(people, 'person', 'people')}. ${whole(left)} left this week.</p>` : `<p>Try a bigger budget, more cooking time, another way to cook or another shop.</p>`}</div>
<div class="pad plan"><div class="seg" role="group" aria-label="How many meals"><span>Meals</span>${[3, 5, 7].map((n) => `<button data-do="plan" data-v="${n}" aria-pressed="${size === n}">${n}</button>`).join('')}</div>
${needsDoctor(p) ? doctorNote : ''}
${ids.length && ids.length < size ? `<p class="note">Only ${ids.length} fit your needs and what’s left of your budget.</p>` : ''}
${ids.map((id) => { const d = dish(s, id), a = planAdjust(s, d); return `<div class="pl"><button class="go" data-do="meal" data-id="${id}">${plate(shares(d, a))}<span><b>${esc(d.name)}</b><small>${d.time ? `${d.time} min` : 'Time not listed'}, ${fact(p, d, a)}</small></span></button><button class="link" data-do="swap" data-id="${id}" aria-label="Swap ${esc(d.name)}">Swap</button></div>`; }).join('')}
${ids.length ? `<h2>${have.length} of 7 food groups</h2><ul class="grp">${Object.entries(GROUPS).map(([k, v]) => `<li class="${have.includes(k) ? 'on' : ''}">${have.includes(k) ? icon(I.check, 16) : ''}${v}${have.includes(k) ? '' : ', missing'}</li>`).join('')}</ul>
${extras.map((id) => { const i = find(items, id); return `<div class="pl ex"><span><b>${esc(i.name)}</b><small>${esc(i.size)}, ${whole(i.price)}. Fills a missing group</small></span><button class="link" data-do="dropextra" data-id="${id}" aria-label="Remove ${esc(i.name)}">Remove</button></div>`; }).join('')}<p class="fine">Groups: ${source('groups')}</p>` : ''}
${ids.length ? '<button class="btn" data-do="addplan">Add all to basket</button>' : ''}
${after.unpriced.length ? `<p class="fine">Not counting ${list(after.unpriced.map((i) => i.name.toLowerCase()))}, which ${after.unpriced.length > 1 ? 'have' : 'has'} no verified price yet.</p>` : ''}
<h2>Planned around</h2><dl class="ard">${around.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
${people > 1 ? '<p class="fine">Meals someone at your table can’t eat are left out too.</p>' : ''}</div>`;
}
