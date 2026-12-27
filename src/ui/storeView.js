import { RECIPES } from '../data/recipes.js';
import { buildBasket, pickItem } from '../domain/basket.js';
import { esc, food, grams, peso, plural, select } from './dom.js';
import { basketInput, storeOf } from './household.js';

function demand(s, b) {
  if (!Object.keys(s.plan).length) return ['No orders yet', 'Wanted ingredients appear here once a household plans a meal.'];
  if (!b.missing.length) return ['You have everything', `Every planned item is in stock. The connected basket is worth ${peso(b.total)} here.`];
  return [`${plural(b.missing.length, 'item')} you can't fill`, `Wanted now: ${b.missing.map((m) => `${esc(food(m.food).toLowerCase())}, ${grams(m.grams)}`).join('; ')}.`];
}

export function storeView(s) {
  const store = storeOf(s), bundles = s.bundles[s.storeId] ?? {};
  const [title, text] = demand(s, buildBasket(basketInput(s)));
  const all = RECIPES.map((r) => ({ r, gaps: Object.keys(r.items).filter((f) => !pickItem(f, 1, store.items)) }));
  const ready = all.filter((x) => !x.gaps.length), almost = all.filter((x) => x.gaps.length === 1);
  return `<section class="band"><h1>${title}</h1><p>${text}</p>
      <label for="sv">Store</label>${select('sv', 'store', [], s.stores.map((x) => [x.id, x.name]), s.storeId)}
      <p class="fine">You see ingredients, never people or health details. Paying can't make a product look healthier.</p></section>
    <section class="band"><h2>Bundles</h2><p>${ready.length ? 'You stock everything for these. Set a discount to feature one to shoppers it already suits.' : 'No recipe can be filled from your shelves yet. Restock an item below.'}</p>
      <ul class="list">${ready.map(({ r }) => `<li><label for="bn-${r.id}"><b>${esc(r.name)}</b></label><span class="field">₱<input id="bn-${r.id}" type="number" min="0" max="500" value="${bundles[r.id] ?? 0}" data-change="bundle" data-args='["${r.id}"]'></span></li>`).join('')}
      ${almost.map(({ r, gaps }) => `<li class="off"><span><b>${esc(r.name)}</b><small>Needs ${esc(food(gaps[0]).toLowerCase())}</small></span></li>`).join('')}</ul></section>
    <section class="band split"><div><h2>Catalog</h2><table class="lines"><thead><tr><th>Item</th><th class="num">Price, ₱</th><th class="num">In stock</th></tr></thead><tbody>${store.items.map((i) => `<tr><td><b>${esc(i.name)}</b><small>${grams(i.pack)}</small></td><td class="num"><input aria-label="Price of ${esc(i.name)}" id="pr-${esc(i.id)}" type="number" min="1" value="${i.price}" data-change="price" data-args='["${esc(i.id)}"]'></td><td class="num"><input aria-label="${esc(i.name)} in stock" id="st-${esc(i.id)}" type="checkbox" ${i.stock ? 'checked' : ''} data-change="stock" data-args='["${esc(i.id)}"]'></td></tr>`).join('')}</tbody></table></div>
      <aside><h2>Add items</h2><p>Paste rows from a spreadsheet: food, name, pack in grams, price, in stock.</p>
        <form data-submit="importCsv" data-args="[]"><label for="csv">Rows</label><textarea id="csv" name="csv" rows="4" required>malunggay,Fresh malunggay,100,18,yes</textarea><button class="btn main">Add to catalog</button></form>
        <p role="status">${esc(s.notice)}</p></aside></section>`;
}
