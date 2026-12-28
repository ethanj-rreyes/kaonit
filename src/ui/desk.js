// Desk screens for the sample grocer and the sample dietitian.
import { AISLES, ITEM } from '../data/items.js';
import { ALLERGENS } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { CONDITIONS, TRIGGERS } from '../data/rules.js';
import { demand } from '../domain/basket.js';
import { find, searchItems, shelf } from '../domain/catalog.js';
import { AVOID, GOALS, blocks, exchangeText } from '../domain/fit.js';
import { count, esc, list, peso, select, whole } from './html.js';

const bar = (title, note) => `<header class="dbar"><div><h1>${title}</h1><p>${note}</p></div><button class="pill" data-do="switch">Sign out</button></header>`;

export function deskRows(s) {
  const g = s.grocer, l = searchItems(shelf(g), { q: s.desk.q });
  if (!l.length) return '<tr><td colspan="4">No product with that name.</td></tr>';
  return l.map((i) => `<tr class="${i.out ? 'off' : ''}"><th scope="row">${esc(i.name)}<small class="mut">${esc(i.size)}, ${esc(i.aisle.toLowerCase())}</small></th><td>${ITEM[i.id]?.price ? peso(ITEM[i.id].price) : 'None yet'}</td><td><span class="money"><span>₱</span><input type="number" inputmode="decimal" min="0" step="0.25" id="price-${i.id}" data-price="${i.id}" value="${g.prices[i.id] ?? (ITEM[i.id] ? '' : i.price)}" placeholder="${ITEM[i.id]?.price ? 'Same' : 'Set price'}" aria-label="Your price for ${esc(i.name)}"></span></td><td><button class="sw" role="switch" aria-checked="${!i.out}" data-do="stock" data-id="${i.id}" aria-label="${esc(i.name)} in stock"><i></i></button></td></tr>`).join('');
}
export function storeView(s) {
  const g = s.grocer, d = s.desk, tabs = [['products', 'Products'], ['demand', 'What people need'], ['deals', 'Meal deals']];
  const need = demand(s.tables), max = Math.max(1, ...need.map((n) => n.qty)), r = d.report, items = shelf(g);
  const body = {
    products: () => `<div class="dtools"><input type="search" id="dq" data-find="desk" aria-label="Search your products" placeholder="Search your products" value="${esc(d.q)}"></div>
<div class="dcols"><table class="dt"><thead><tr><th scope="col">Product</th><th scope="col">Official price</th><th scope="col">Your price</th><th scope="col">In stock</th></tr></thead><tbody id="results">${deskRows(s)}</tbody></table>
<aside><h2>Upload a price list</h2><p class="mut">A CSV with name, size, price, aisle and in stock. Matching products are updated and new ones are added.</p><label class="btn alt file">Choose a CSV file<input type="file" id="csvfile" accept=".csv,text/csv"></label><form id="csv"><label class="fld" for="csvtext">Or paste it here</label><textarea id="csvtext" rows="6">name,size,price,aisle,in stock
Pechay,¼ kg,28,Vegetables,yes
Mega sardines,155 g,24.50,Canned,yes</textarea><button class="btn">Update prices</button></form>${r ? `<div class="note" role="status"><b>${count(r.count, 'product')} updated</b>${r.errors.map((e) => `<br>${esc(e)}`).join('')}</div>` : ''}</aside></div>`,
    demand: () => (need.length ? `<p class="mut">Packs in people’s baskets right now. You don’t see who they are.</p><ul class="bars">${need.map((n) => { const i = find(items, n.id); return `<li><span>${esc(i.name)}${i.out ? ' <b class="no">sold out</b>' : !i.price ? ' <b class="no">no price</b>' : ''}</span><i style="width:${(n.qty / max) * 100}%"></i><b>${n.qty}</b></li>`; }).join('')}</ul>` : '<h2>No baskets yet</h2><p class="mut">When people add food, you’ll see what to stock.</p>'),
    deals: () => `<p class="mut">Take pesos off when someone adds a whole meal and shops with you.</p><table class="dt"><thead><tr><th scope="col">Meal</th><th scope="col">Pesos off</th></tr></thead><tbody>${RECIPES.map((m) => `<tr><th scope="row">${m.name}<small class="mut">${m.c}</small></th><td><span class="money"><span>₱</span><input type="number" inputmode="numeric" min="0" max="500" id="deal-${m.id}" data-deal="${m.id}" value="${g.deals[m.id] ?? ''}" placeholder="0" aria-label="Pesos off ${m.name}"></span></td></tr>`).join('')}</tbody></table>`,
  }[d.tab]();
  return `${bar(esc(g.name), 'Sample store')}<nav class="dtabs" aria-label="Store">${tabs.map(([k, l]) => `<button data-do="dtab" data-v="${k}" ${d.tab === k ? 'aria-current="page"' : ''}>${l}</button>`).join('')}</nav><div class="dbody">${body}</div>`;
}

function shared(a) {
  const h = a.shared, out = [['Age', a.age === '13' ? '13 to 17' : '18 or older']];
  if ('condition' in h) {
    out.push(['Goal', GOALS[h.goal]], ['Condition', CONDITIONS[h.condition].label]);
    if (h.condition === 'diabetes') out.push(['Insulin or medicine', { yes: 'Yes', no: 'No', unsure: 'Not sure' }[h.medicine] ?? 'Not answered']);
    if (h.triggers.length) out.push(['Triggers', list(h.triggers.map((t) => TRIGGERS[t].label))]);
    out.push(['Allergies', h.allergies.length ? list(h.allergies.map((x) => ALLERGENS[x])) : 'None'], ['Doesn’t eat', h.avoid.length ? list(h.avoid.map((x) => AVOID[x])) : 'Nothing listed']);
  }
  for (const [k, v] of Object.entries(a.details ?? {})) out.push([k, v]);
  if (h.meals) out.push(['Meals planned', h.meals.length ? h.meals.map((m) => { const r = RECIPES.find((x) => x.id === m); return r ? `${r.name}${a.carbs?.[m] != null ? ` (${exchangeText(a.carbs[m])} of carbs)` : ''}` : 'Their own recipe'; }).join(', ') : 'None yet']);
  if (h.basket) out.push(['Added to basket', Object.keys(h.basket).length ? list(Object.entries(h.basket).map(([id, q]) => `${q} × ${ITEM[id]?.name ?? 'store item'}`)) : 'Nothing yet']);
  return out;
}
export function dietView(s) {
  const a = s.asks.find((x) => x.id === s.desk.open) ?? s.asks.at(-1);
  if (!a) return `${bar('Questions', 'Sample dietitian')}<div class="dbody"><h2>No questions yet</h2><p class="mut">People decide when to ask and what you can see. Their questions show up here.</p></div>`;
  const facts = { allergies: [], avoid: [], triggers: [], condition: 'none', ...a.shared }, ok = RECIPES.filter((r) => !blocks(r, facts).length);
  return `${bar('Questions', 'Sample dietitian')}<div class="dbody dcols ask"><div class="inbox">${s.asks.slice().reverse().map((x) => `<button data-do="openask" data-id="${x.id}" ${x === a ? 'aria-current="true"' : ''}><b>${esc(x.name)}</b><small>${x.reply ? 'Answered' : 'Waiting'}</small><span>${esc(x.text)}</span></button>`).join('')}</div>
<section><h2>${esc(a.name)} asks</h2><p class="q">${esc(a.text)}</p>${a.guardian ? '<p class="mut">A parent or guardian knows about this question.</p>' : ''}<h3>Assessment</h3><dl class="facts">${shared(a).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
${!('condition' in a.shared) ? `<p class="note">${esc(a.name)} didn’t share health details.</p>` : ''}
<form id="reply"><label class="fld" for="rfound">Nutrition diagnosis</label><textarea id="rfound" rows="2" maxlength="600" placeholder="Problem, its cause and the signs">${esc(a.found)}</textarea><label class="fld" for="rtext">Intervention</label><textarea id="rtext" rows="5" maxlength="1200" aria-describedby="e-rtext">${esc(a.reply)}</textarea><p class="err" id="e-rtext" aria-live="polite"></p>${select('ridea', '', [['', 'No suggestion'], ...ok.map((r) => [r.id, r.name])], a.idea ?? '', 'Suggest a meal')}<div class="duo"><label class="fld" for="rwatch">What to monitor<input id="rwatch" maxlength="200" placeholder="Rice portions, blood sugar log" value="${esc(a.watch)}"></label>${select('ragain', '', [['', 'Not set'], ['1', '1 week'], ['2', '2 weeks'], ['4', '4 weeks']], a.again ?? '', 'Check again in')}</div><button class="btn">${a.reply ? 'Update reply' : 'Send reply'}</button></form></section></div>`;
}
export { AISLES, whole };
