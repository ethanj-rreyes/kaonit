import { RECIPES } from '../data/recipes.js';
import { buildBasket, pickItem } from '../domain/basket.js';
import { esc, food, grams, peso, select } from './dom.js';
import { basketInput, storeOf } from './household.js';

export function storeView(s) {
  const store = storeOf(s), b = buildBasket(basketInput(s)), bundles = s.bundles[s.storeId] ?? {};
  const whole = RECIPES.map((r) => {
    const foods = Object.keys(r.items), gaps = foods.filter((f) => !pickItem(f, 1, store.items));
    return { r, gaps };
  });
  const ready = whole.filter((x) => !x.gaps.length), almost = whole.filter((x) => x.gaps.length === 1);
  return `<section class="leaf"><div class="wrap head"><div><h1>${b.missing.length ? `${b.missing.length} wanted item${b.missing.length > 1 ? 's' : ''} you can't sell yet` : 'Every wanted item is in stock'}</h1>
      <p>${b.missing.length ? b.missing.map((m) => `${esc(food(m.food))}, ${grams(m.grams)}`).join('; ') : `The connected basket is worth ${peso(b.total)} here.`}</p>
      <p class="fine">You see ingredients only, never people or health details. Payment can't make a product look healthier.</p></div>
      <div><label for="sv">Store</label>${select('sv', 'store', [], s.stores.map((x) => [x.id, x.name]), s.storeId)}</div></div></section>
    <section class="band"><h2>Recipe bundles</h2><p>${ready.length} recipes can be filled from your shelves. Set pesos off to feature one to shoppers it already suits.</p>
      <div class="bundles">${ready.map(({ r }) => `<div><b>${esc(r.name)}</b><label for="bn-${r.id}">Pesos off</label><input id="bn-${r.id}" type="number" min="0" max="500" value="${bundles[r.id] ?? 0}" data-change="bundle" data-args='["${r.id}"]'></div>`).join('')}</div>
      ${almost.length ? `<h3>One item away</h3><ul class="plain">${almost.map(({ r, gaps }) => `<li><span>${esc(r.name)}</span><span>needs ${esc(food(gaps[0]).toLowerCase())}</span></li>`).join('')}</ul>` : ''}</section>
    <section class="band soft"><div class="split"><div><h2>Catalog</h2><table class="lines"><thead><tr><th>Item</th><th>Pack</th><th>Price</th><th>In stock</th></tr></thead><tbody>${store.items.map((i) => `<tr><td><b>${esc(i.name)}</b></td><td>${grams(i.pack)}</td><td><input aria-label="Price of ${esc(i.name)}" id="pr-${esc(i.id)}" type="number" min="1" value="${i.price}" data-change="price" data-args='["${esc(i.id)}"]'></td><td><input aria-label="${esc(i.name)} in stock" id="st-${esc(i.id)}" type="checkbox" ${i.stock ? 'checked' : ''} data-change="stock" data-args='["${esc(i.id)}"]'></td></tr>`).join('')}</tbody></table></div>
      <aside><h2>Add your catalog</h2><p>No API needed. Paste rows from a spreadsheet saved as CSV: food, name, pack in grams, price, in stock.</p>
        <form data-submit="importCsv" data-args="[]"><label for="csv">Rows</label><textarea id="csv" name="csv" rows="6" required>malunggay,Fresh malunggay,100,18,yes</textarea><button class="btn main">Add to catalog</button></form>
        <p role="status" class="notice">${esc(s.notice)}</p></aside></div></section>`;
}
