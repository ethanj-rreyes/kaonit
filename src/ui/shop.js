// Shop: aisles, sorting, and what's in each product.
import { SALE, RECORDS } from '../data/foods.js';
import { SODIUM_ALL } from '../data/rules.js';
import { AISLES, ALLERGENS, ITEM } from '../data/items.js';
import { LABEL } from '../data/labels.js';
import { SORTS, clashes, find, isBestPrice, nutrition, per100, searchItems, shelf, similar } from '../domain/catalog.js';
import { bill } from '../domain/basket.js';
import { me, storeOf, table } from '../state/store.js';
import { tabIcon } from './icons.js';
import { PRICE_SOURCE, count, esc, link, list, num, peso, select, source, whole } from './html.js';

export const priceText = (i) => (!i.price ? 'Add' : i.per && !/100|liter/.test(i.unit) ? whole(i.price) : peso(i.price));
const perText = (i) => `${peso(+i.per.toFixed(i.per < 20 ? 2 : 0))} per ${i.unit}`;
export function tag(s, i) {
  const q = table(s).basket[i.id]?.qty;
  if (i.out && !q) return '<span class="sold">Sold out</span>';
  return q ? `<span class="tag on"><button data-do="sub" data-id="${i.id}" aria-label="Remove one ${esc(i.name)}">−</button><b>${q}</b><button data-do="plus" data-id="${i.id}" aria-label="Add one ${esc(i.name)}">+</button></span>`
    : `<button class="tag" data-do="plus" data-id="${i.id}" aria-label="Add ${esc(i.name)}, ${i.price ? peso(i.price) : 'no verified price yet'}">${priceText(i)}</button>`;
}
function fact(i, sort) {
  const n = nutrition(i.id), say = (v, u, name, d = 1) => (v == null ? `No ${name} figure yet` : `${num(v, d)} ${u} per 100 g`);
  if (sort === 'protein') return say(n?.[1], 'g protein', 'protein');
  if (sort === 'fiber') return say(n?.[4], 'g fiber', 'fiber');
  if (sort === 'sodium') return say(n?.[6], 'mg sodium', 'sodium', 0);
  if (sort === 'unit' && per100(i)) return `${peso(+per100(i).toFixed(2))} per 100 ${/ml|liter/.test(i.unit) ? 'ml' : 'g'}`;
  return i.per ? perText(i) : i.price ? '' : 'No verified price yet';
}
export function itemCard(s, i, items, sort) {
  const bad = clashes(i.id, me(s));
  return `<div class="prod ${table(s).basket[i.id] ? 'has' : ''}"><button class="pin" data-do="item" data-id="${i.id}"><b>${esc(i.name)}</b><small>${esc(i.size)}</small><small>${fact(i, sort)}</small>${bad.length ? `<small class="no">Contains ${bad.map((a) => ALLERGENS[a].toLowerCase()).join(', ')}</small>` : isBestPrice(items, i) ? '<small class="low">Best price for its size</small>' : ''}</button>${tag(s, i)}</div>`;
}
export function shopResults(s) {
  const items = shelf(storeOf(s)), f = s.shop, l = searchItems(items, f);
  if (!l.length) return '<div class="pad"><h2>Nothing matches</h2><p class="mut">Try another word or price.</p><button class="link" data-do="clearshop">Clear search and price</button></div>';
  const grid = (x) => `<div class="grid">${x.map((i) => itemCard(s, i, items, f.sort)).join('')}</div>`;
  if (f.sort) return `<section class="pad res"><h2>${count(l.length, 'item')}</h2>${grid(l)}</section>`;
  return [...new Set(l.map((i) => i.type))].map((t) => `<section class="pad res"><h2>${esc(t)}</h2>${grid(l.filter((i) => i.type === t))}</section>`).join('');
}
const front = (s) => `<div class="aisles">${AISLES.map((a) => `<button data-do="aisle" data-v="${a}"><b>${a}</b><small>${shelf(storeOf(s)).filter((i) => i.aisle === a).length} items</small></button>`).join('')}</div>`;

/** First stop in the shop: choose where, and see what your basket costs there. */
function whichShop(s) {
  const t = table(s), filled = Object.keys(t.basket).length > 0, here = me(s).store;
  const shops = [['ref', null, 'Metro Manila market', 'Market and suggested retail prices'], [s.grocer.id, s.grocer, esc(s.grocer.name), 'Sample store']];
  return `<div class="start"><h1>Where are you shopping?</h1>${shops.map(([id, store, name, about]) => {
    const b = bill(t, shelf(store), store?.deals);
    return `<button class="role" data-do="pickshop" data-id="${id}" ${s.shop.asked && here === id ? 'aria-current="true"' : ''}>${tabIcon('shop')}<span><b>${name}</b><small>${about}</small>${filled ? `<small class="cost">Your basket: ${peso(+b.total.toFixed(2))}${b.gaps ? `, ${count(b.gaps, 'item')} without a price` : ''}</small>` : ''}</span></button>`;
  }).join('')}</div>`;
}

export function shopView(s) {
  if (!s.shop.picked) return whichShop(s);
  const f = s.shop, store = storeOf(s), home = f.aisle === 'All' && !f.q && !f.sort && !f.max;
  return `<div class="top stick"><div class="hd"><h1>${store ? esc(store.name) : 'Metro Manila market'}</h1><button class="link" data-do="changeshop">Change shop</button></div><input type="search" id="q" data-find="shop" aria-label="Search food and drinks" placeholder="Search food and drinks" value="${esc(f.q)}">
<div class="tabs2" role="group" aria-label="Aisle">${['All', ...AISLES].map((a) => `<button data-do="aisle" data-v="${a}" aria-pressed="${!f.q && f.aisle === a}">${a}</button>`).join('')}</div></div>
<div class="two">${select('s-sort', 'shop.sort', Object.entries(SORTS).map(([k, v]) => [k, v.label]), f.sort, 'Sort')}${select('s-max', 'shop.max', [['', 'Any price'], ['25', 'Under ₱25'], ['50', 'Under ₱50'], ['100', 'Under ₱100']], f.max, 'Price')}</div>
${home ? front(s) : ''}<div id="results">${shopResults(s)}</div>
<div class="srcs pad">${store ? `<p>${esc(store.name)} is a sample store, so its prices are made up. Items it hasn’t priced show official prices.</p>` : ''}<p>Fresh food, rice and oil: ${PRICE_SOURCE.da}</p><p>Brands: ${PRICE_SOURCE.dti}</p></div>`;
}

const NAMES = [['Energy', 'kcal', 0], ['Protein', 'g', 1], ['Carbs', 'g', 1], ['Sugars', 'g', 1], ['Fiber', 'g', 1], ['Fat', 'g', 1], ['Sodium', 'mg', 0]];
export function itemSheet(s, id) {
  const store = storeOf(s), items = shelf(store), i = find(items, id), L = LABEL[id], u = !L && SALE[id] && RECORDS[SALE[id]], na = nutrition(id)?.[6], p = me(s);
  const teen = p.age === '13', salt = L ? L.n[6] : na, share = Math.round((salt / SODIUM_ALL) * 100), flag = salt == null ? '' : share >= 1 ? `${share}% of a day’s sodium limit in ${L ? L.u : '100 g'}` : 'Almost no sodium', bad = clashes(id, p);
  const mates = similar(items, i).filter((x) => x.id !== id).sort((a, b) => a.per - b.per).slice(0, 3);
  const val = (v, unit, d) => (v == null ? 'Not listed' : `<b>${num(v, d)}</b> ${unit}`), both = L && L.g !== 100;
  const table_ = L || u ? `<table class="lab"><thead><tr><td></td>${L ? `<th scope="col">${L.u}</th>` : ''}${both || u ? `<th scope="col">per 100 ${L && /ml/.test(L.u) ? 'ml' : 'g'}</th>` : ''}</tr></thead><tbody>${NAMES.map(([l, unit, d], k) => {
    if (teen && k === 0) return '';
    const v = (L ?? u).n[k];
    return `<tr><th scope="row">${l}</th>${L ? `<td>${val(v, unit, d)}</td>` : ''}${both ? `<td>${v == null ? '' : val((v * 100) / L.g, unit, d)}</td>` : ''}${u ? `<td>${val(v, unit, d)}</td>` : ''}</tr>`;
  }).join('')}</tbody></table>` : '<p class="mut">No verified figures yet. Check the pack.</p>';
  return [i.name, `<div class="buy"><div><span>${esc(i.size)}</span><small class="mut">${i.per ? perText(i) : i.price ? '' : 'No verified price yet'}</small></div>${tag(s, i)}</div>
${bad.length ? `<p class="note">Contains ${list(bad.map((a) => ALLERGENS[a].toLowerCase()))}, which is on your allergy list.</p>` : ''}
<h3>Nutrition</h3>${L?.avg ? `<p class="fine">${L.avg}</p>` : ''}${flag ? `<p class="flag">${flag}</p>` : ''}${table_}${L?.note ? `<p class="fine">${L.note}</p>` : ''}
${mates.length ? `<h3>Similar items</h3>${mates.map((m) => `<div class="buy"><button class="info" data-do="item" data-id="${m.id}">${esc(m.name)}<small class="mut">${esc(m.size)}, ${perText(m)}</small></button>${tag(s, m)}</div>`).join('')}` : ''}
<h3>Where this comes from</h3><div class="srcs">${i.price ? `<p>Price: ${i.own ? `${esc(store.name)}, a sample store with made-up prices.` : LABEL[id] || /^w\d/.test(id) ? PRICE_SOURCE.dti : PRICE_SOURCE.da}</p>` : ''}
${L ? `<p>Nutrition: ${link(L.s[1], L.s[0])}.</p>` : u ? `<p>Nutrition: ${u.url ? link(u.url, 'DOST-FNRI, Philippine Food Composition Tables') : source('usda')}, record ${SALE[id]}, “${u.name}”.</p>` : ''}${flag ? `<p>Sodium limit of 2,000 mg a day for adults: ${source('salt')}.</p>` : ''}</div>`];
}
export { ITEM };
