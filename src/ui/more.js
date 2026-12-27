// Basket, Ask and You.
import { CONDITIONS } from '../data/rules.js';
import { shelf } from '../domain/catalog.js';
import { bill } from '../domain/basket.js';
import { GOALS, isTeen } from '../domain/fit.js';
import { dish, dishes, me, storeOf, table } from '../state/store.js';
import { count, esc, peso, picks, select, whole } from './html.js';
import { I, icon } from './icons.js';
import { FIELDS } from './start.js';

const nameOf = (s, id) => esc(s.people.find((p) => p.id === id)?.name ?? 'Someone');

export function basketView(s) {
  const t = table(s), p = me(s), store = storeOf(s), b = bill(t, shelf(store), store?.deals), group = t.members.length > 1;
  const budget = t.members.reduce((x, id) => x + s.people.find((q) => q.id === id).budget, 0), left = budget - b.total;
  if (!b.lines.length) return `<div class="empty"><h1>Your basket is empty</h1><p>Pick a meal and its ingredients land here, or fill it yourself.</p><button class="btn" data-do="tab" data-tab="meals">Pick a meal</button><button class="btn alt" data-do="tab" data-tab="shop">Go to the shop</button></div>`;
  const other = store ? null : s.grocer, ob = bill(t, shelf(other), other?.deals), meals = Object.entries(t.meals).map(([id, n]) => [dish(s, id), n]).filter(([d]) => d);
  return `<div class="bay"><p class="big">${whole(Math.abs(left))} ${left < 0 ? 'over' : 'left'}</p><div class="bud"><i style="width:${Math.min(100, (b.total / budget) * 100)}%"></i></div><p>of ${group ? 'your table’s' : 'your'} ${peso(budget)} for this week</p>
<div class="slot"></div><div class="roll"><div class="rcpt"><p class="shopat">${store ? esc(store.name) : 'Metro Manila market and SRP prices'}</p>${b.lines.map((l) => `<div class="ln ${l.got ? 'got' : ''}"><button class="tick" data-do="got" data-id="${l.id}" aria-pressed="${l.got}" aria-label="Got ${esc(l.item.name)}">${l.got ? icon(I.check, 16) : ''}</button><div><button class="info" data-do="item" data-id="${l.id}">${esc(l.item.name)}</button><small class="mut">${esc(l.item.size)}${group ? `, ${l.by === p.id ? 'you' : nameOf(s, l.by)}` : ''}</small></div>
<span class="qty"><button data-do="sub" data-id="${l.id}" aria-label="Remove one ${esc(l.item.name)}">−</button><b>${l.qty}</b><button data-do="plus" data-id="${l.id}" aria-label="Add one ${esc(l.item.name)}">+</button></span><span class="p">${l.state === 'ok' ? peso(l.cost) : l.state === 'out' ? 'Sold out' : 'No price'}</span></div>`).join('')}
${b.off ? `<div class="ln"><div><b>Meal deals</b></div><span class="p">−${peso(b.off)}</span></div>` : ''}<div class="ln tot"><div><b>Total</b></div><span class="p">${peso(+b.total.toFixed(2))}</span></div>${b.gaps ? `<small class="mut">${count(b.gaps, 'item')} without a price ${b.gaps === 1 ? 'isn’t' : 'aren’t'} in this total.</small>` : ''}</div></div>
${t.got.length ? '<button class="btn alt" data-do="cleargot">Clear what you’ve got</button>' : ''}</div>
<div class="pad"><h2>Compare stores</h2><button class="row" data-do="store" data-id="${other ? other.id : 'ref'}"><span><b>${other ? `${esc(other.name)}` : 'Metro Manila market and SRP prices'}</b><small class="mut">${other ? 'Sample store. ' : ''}${ob.gaps ? `${count(ob.gaps, 'item')} without a price` : 'Has everything'}</small></span><span class="p">${peso(+ob.total.toFixed(2))}</span></button>
${meals.length ? `<h2>Cooking this week</h2><ul class="lst">${meals.map(([d, n]) => `<li><span>${esc(d.name)}<small class="mut">${count(n, 'serving')}</small></span><button class="link" data-do="cooked" data-id="${d.id}">Cooked it</button></li>`).join('')}</ul>` : ''}</div>`;
}

export function askView(s) {
  const p = me(s), mine = s.asks.filter((a) => a.by === p.id), teen = isTeen(p), f = s.askDraft ?? { health: false, basket: true };
  return `<div class="top"><h1>Ask a dietitian</h1><p>When you want a second opinion. It’s up to you what they see.</p></div><div class="pad">
${mine.slice().reverse().map((a) => { const idea = a.idea && dish(s, a.idea); return `<article class="thread"><p class="q">${esc(a.text)}</p>${a.reply ? `<p class="a"><b>Sample dietitian</b><br>${esc(a.reply)}</p>${idea ? `<div class="fix"><p>Suggested meal: <b>${esc(idea.name)}</b></p><button class="btn sm" data-do="idea" data-id="${a.id}" data-meal="${idea.id}">See it</button><button class="link" data-do="skipidea" data-id="${a.id}">Skip</button></div>` : ''}` : '<p class="mut">Waiting for a reply</p>'}<button class="link" data-do="delask" data-id="${a.id}">Delete</button></article>`; }).join('')}
<form id="ask" novalidate><label class="fld" for="at">${mine.length ? 'Ask something else' : 'Your question'}</label><textarea id="at" rows="4" maxlength="600" aria-describedby="e-at" placeholder="Is this enough protein for the week?">${esc(f.text)}</textarea><p class="err" id="e-at" aria-live="polite"></p>
<fieldset><legend>Share with your question</legend>${picks('share', 'checkbox', [['basket', 'My meals and what I added to the basket'], ['health', 'My goal, allergies and health condition']], [f.basket && 'basket', f.health && 'health'])}</fieldset>
<details><summary>Add details a dietitian usually asks for</summary><p class="fine">All optional.</p>${[['height', 'Height', '160 cm'], ['weight', 'Weight', '55 kg'], ['meds', 'Medicines and supplements', ''], ['labs', 'Recent lab results', ''], ['dayfood', 'What you eat on a normal day', '']].filter(([k]) => !teen || !['height', 'weight'].includes(k)).map(([k, l, h]) => `<label class="fld" for="d-${k}">${l}</label><input id="d-${k}" data-detail="${l}" maxlength="200" placeholder="${h}">`).join('')}</details>
${teen ? `${picks('guardian', 'checkbox', [['yes', 'My parent or guardian knows I’m asking']], [])}<p class="err" id="e-guardian" aria-live="polite"></p>` : ''}
<button class="btn">Send question</button></form><p class="fine">For chest pain, fainting or anything sudden, call 911 or go to the nearest hospital.</p></div>`;
}

export function youView(s) {
  const p = me(s), t = table(s), open = s.edit;
  const part = (k, title, summary) => `<details class="sec" ${open === k ? 'open' : ''} data-sec="${k}"><summary><b>${title}</b><small class="mut">${summary}</small></summary><div class="edit">${FIELDS[k](p, s)}</div></details>`;
  return `<div class="top"><h1>${esc(p.name)}</h1></div><div class="pad">
${t.requests.map((id) => `<div class="note"><b>${nameOf(s, id)} wants to share your basket</b><div class="links"><button class="btn sm" data-do="join" data-id="${id}" data-yes="1">Accept</button><button class="link" data-do="join" data-id="${id}">Decline</button></div></div>`).join('')}
<h2>Your table</h2><div class="code"><span>Friend code</span><b>${t.code}</b></div><p class="fine">${t.members.length > 1 ? `You share a basket and budget with ${t.members.filter((m) => m !== p.id).map((m) => nameOf(s, m)).join(' and ')}. Your health details stay private.` : 'Give this to someone to share one basket.'}</p>
${t.members.length > 1 ? '<button class="link" data-do="leave">Leave this table</button>' : `<form id="joinform" class="inline"><input id="joincode" aria-label="Friend’s code" placeholder="Enter a friend’s code" maxlength="7"><button class="btn sm">Ask to join</button></form><p class="err" id="e-joincode" aria-live="polite"></p>`}
<h2>Your profile</h2>${part('food', 'Food', [GOALS[p.goal], p.allergies.length ? count(p.allergies.length, 'allergy', 'allergies') : 'no allergies'].join(', '))}${part('health', 'Health', p.condition === 'none' ? 'Nothing added' : CONDITIONS[p.condition].label)}${part('day', 'Cooking time', `Up to ${p.time} minutes`)}${part('budget', 'Budget and store', `${whole(p.budget)} a week`)}
<div class="stack"><button class="btn alt" data-do="switch">Switch profile</button><button class="link mid" data-do="reset">Reset the demo</button></div></div>`;
}
export { dishes, select };
