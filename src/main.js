// Wires screens to state. Every button names its action in data-do.
import { dish, actions, fresh, load, me, save, servingsOf, adjustOf, storeOf, table } from './state/store.js';
import { FOODS } from './data/foods.js';
import { find, shelf } from './domain/catalog.js';
import { makePlan, planAdjust, swapMeal, withMeals } from './state/planner.js';
import { planView } from './ui/plan.js';
import { shares, shopping } from './domain/meals.js';
import { parsePrices } from './domain/csv.js';
import { TAB } from './ui/icons.js';
import { esc, whole } from './ui/html.js';
import { plate } from './ui/plate.js';
import { opening, peopleView, roleView, setupErrors, setupView } from './ui/start.js';
import { cookSheet, mealResults, mealView, mealsView, recipeLive, recipeRows, recipeSheet } from './ui/meals.js';
import { itemSheet, priceText, shopResults, shopView } from './ui/shop.js';
import { askView, basketView, youView } from './ui/more.js';
import { deskRows, dietView, storeView } from './ui/desk.js';

let s = load(), recipe = null, returnTo = null, scrolls = {};
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], main = $('#main'), sheetEl = $('#sheet');
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const say = (t) => { $('#say').textContent = t; };
const items = () => shelf(storeOf(s));

const VIEWS = { meals: () => (s.open === 'plan' && s.plan ? planView(s) : s.open && dish(s, s.open) ? mealView(s) : mealsView(s)), shop: () => shopView(s), basket: () => basketView(s), ask: () => askView(s), you: () => youView(s) };
const view = () => (s.screen === 'role' ? roleView() : s.screen === 'people' ? peopleView(s) : s.screen === 'setup' ? setupView(s) : s.role === 'store' ? storeView(s) : s.role === 'diet' ? dietView(s) : VIEWS[s.tab]());
const where = () => [s.screen, s.role, s.me, s.tab, s.open, s.step].join('|');
let shown = '';

function nav() {
  const on = s.screen === 'app' && s.role === 'home', el = $('#tabs');
  if (!on) { el.innerHTML = ''; return; }
  const n = Object.values(table(s).basket).reduce((a, l) => a + l.qty, 0), dot = { basket: n || '', you: table(s).requests.length || '' };
  el.innerHTML = [['meals', 'Meals'], ['shop', 'Shop'], ['basket', 'Basket'], ['ask', 'Ask'], ['you', 'You']].map(([k, l]) => `<button data-do="tab" data-tab="${k}" ${s.tab === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 28 28" aria-hidden="true">${TAB[k]}</svg>${l}${dot[k] ? `<span class="n">${dot[k]}</span>` : ''}</button>`).join('');
}
/** Finds the same control again after a redraw, so keyboard users keep their place. */
function twin(el) {
  if (!el || !el.dataset) return null;
  if (el.id) return document.getElementById(el.id);
  if (!el.dataset.do) return null;
  const key = (x) => x.dataset.do + (x.dataset.id ?? '') + (x.dataset.v ?? '') + (x.dataset.tab ?? '');
  const root = el.closest('#sheet') ? sheetEl : document, all = [...root.querySelectorAll('[data-do]')];
  return all.find((x) => key(x) === key(el)) ?? (['plus', 'sub'].includes(el.dataset.do) ? all.find((x) => x.dataset.id === el.dataset.id && ['plus', 'sub'].includes(x.dataset.do)) : null);
}
function render() {
  const now = where(), moved = now !== shown, active = document.activeElement, y = main.scrollTop, lanes = [...main.querySelectorAll('.track,.tabs2,.chips')].map((e) => e.scrollLeft);
  document.body.dataset.frame = s.screen === 'app' && s.role !== 'home' ? 'desk' : 'phone';
  main.classList.toggle('enter', moved);
  main.innerHTML = view(); nav();
  if (moved) { main.scrollTop = scrolls[now] ?? 0; main.focus({ preventScroll: true }); shown = now; } else {
    main.scrollTop = y;
    [...main.querySelectorAll('.track,.tabs2,.chips')].forEach((e, i) => { e.scrollLeft = lanes[i] ?? 0; });
    if (main.contains(active) || active === document.body) return;
  }
}
function update(next, { quiet } = {}) {
  const active = document.activeElement, from = main.querySelector('#plate') && s.open ? shares(dish(s, s.open), adjustOf(s, s.open)) : null, before = where();
  if (where() === shown) scrolls[before] = main.scrollTop;
  s = next; save(s);
  if (quiet) return;
  render();
  if (before === where()) twin(active)?.focus({ preventScroll: true });
  if (s.open && s.tab === 'meals' && $('#plate')) morph(before === where() && from ? from : [0.5, 0.25, 0.25], shares(dish(s, s.open), adjustOf(s, s.open)), before !== where());
}

let run = 0;
function morph(from, to, spin) {
  const el = $('#plate'), id = ++run, t0 = performance.now();
  if (still() || from.every((x, i) => Math.abs(x - to[i]) < 0.001)) { el.innerHTML = plate(to); return; }
  const step = (t) => {
    if (id !== run || !el.isConnected) return;
    const p = Math.min(1, (t - t0) / 550), e = 1 - (1 - p) ** 3;
    el.innerHTML = plate(from.map((x, i) => x + (to[i] - x) * e));
    if (spin) el.firstChild.style.transform = `rotate(${(1 - e) * -100}deg)`;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
/** A price tag flies to the basket, whatever the product is. */
function fly(id, box, wait = 0) {
  if (still() || !box) return;
  setTimeout(() => {
    const app = $('#app').getBoundingClientRect(), icon = $('#tabs [data-tab=basket] svg');
    if (!icon) return;
    const to = icon.getBoundingClientRect(), e = document.createElement('div');
    e.className = 'fly tag'; e.textContent = priceText(find(items(), id)); $('#app').append(e);
    const x0 = box.left - app.left, y0 = Math.min(box.top - app.top, app.height - 120), x1 = to.left - app.left + to.width / 2 - 46, y1 = to.top - app.top - 14, c = 2 * (Math.min(y0, y1) - 90) - (y0 + y1) / 2;
    const frames = Array.from({ length: 13 }, (_, i) => { const p = i / 12; return { transform: `translate(${x0 + (x1 - x0) * p}px,${(1 - p) ** 2 * y0 + 2 * p * (1 - p) * c + p * p * y1}px) rotate(${p * 24}deg) scale(${1 - p * 0.65})` }; });
    e.animate(frames, { duration: 540, easing: 'cubic-bezier(.35,.1,.7,.9)' }).finished.finally(() => {
      e.remove(); $('#tabs [data-tab=basket] svg')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.28,.72)' }, { transform: 'scale(.9,1.18)' }, { transform: 'scale(1)' }], { duration: 320 });
    });
  }, wait);
}

let sheetNow = null;
function openSheet(make) {
  const was = !!sheetNow, y = was ? $('.pane').scrollTop : 0, same = sheetNow === make;
  if (!was) returnTo = document.activeElement;
  sheetNow = make;
  const [title, body] = make();
  sheetEl.className = was ? 'on still' : 'on';
  sheetEl.innerHTML = `<div class="scrim" data-do="shut"></div><div class="pane" role="dialog" aria-modal="true" aria-labelledby="st" tabindex="-1"><div class="ph"><h2 id="st">${esc(title)}</h2><button data-do="shut" aria-label="Close">×</button></div>${body}</div>`;
  main.inert = true; $('#tabs').inert = true;
  if (same) $('.pane').scrollTop = y; else $('.pane').focus({ preventScroll: true });
}
function shut() {
  if (!sheetNow) return;
  sheetNow = null; recipe = null; sheetEl.className = ''; sheetEl.innerHTML = ''; main.inert = false; $('#tabs').inert = false;
  (returnTo?.isConnected ? returnTo : twin(returnTo) ?? main).focus({ preventScroll: true });
}
const errors = (map) => { let first; for (const [id, m] of Object.entries(map)) { const e = $(`#e-${id}`); if (e) e.textContent = m; if (m && !first) first = id; } if (first) (document.getElementById(first) ?? main).focus(); return !!first; };
const patch = (key, v) => ({ ...s, [key]: { ...s[key], ...v } });
const startRecipe = (d) => { recipe = d ? { id: d.id, name: d.name, time: d.time, c: d.c, g: { ...d.g } } : { name: '', time: '', c: 'Filipino', g: {} }; const r = recipe; openSheet(() => recipeSheet(r)); };

const DO = {
  role: (d) => update(d.role === 'home' ? { ...s, role: 'home', screen: 'people' } : actions.signIn(s, d.role)),
  signin: (d) => update(actions.signIn(s, 'home', d.id)),
  newprofile: () => update(actions.startProfile(s)),
  back: () => {
    if (s.screen === 'app') return update({ ...s, open: s.via === 'plan' && s.plan && s.open !== 'plan' ? 'plan' : null, via: null });
    if (s.screen === 'setup' && s.step > 0) return update({ ...s, step: s.step - 1 });
    return update(s.screen === 'setup' ? { ...s, screen: 'people', draft: null } : { ...s, screen: 'role', role: null });
  },
  switch: () => { shut(); update(s.role === 'home' ? { ...actions.signOut(s), role: 'home', screen: 'people' } : actions.signOut(s)); },
  reset: (d, el) => { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = 'Tap again to clear everything'; return; } scrolls = {}; update(fresh()); },
  tab: (d) => update({ ...s, tab: d.tab, open: d.tab === 'meals' && s.tab !== 'meals' ? s.open : null }),
  meal: (d) => {
    shut();
    const planned = s.open === 'plan', next = planned ? actions.adjustMeal(s, d.id, planAdjust(s, dish(s, d.id))) : s;
    update({ ...next, tab: 'meals', open: d.id, via: planned ? 'plan' : null });
  },
  plan: (d) => { update({ ...s, plan: makePlan(s, { size: Number(d.v ?? 5) }), open: 'plan', tab: 'meals', via: null }); main.scrollTop = 0; say('Plan ready'); },
  swap: (d) => { const plan = swapMeal(s, d.id); if (plan === s.plan) return say('Nothing else fits right now'); const i = s.plan.ids.indexOf(d.id); update({ ...s, plan }); $$('.pl')[i]?.classList.add('new'); say(`Swapped for ${dish(s, plan.ids[i]).name}`); },
  dropextra: (d) => update({ ...s, plan: { ...s.plan, extras: s.plan.extras.filter((x) => x !== d.id) } }),
  doctorok: () => { const open = s.open, size = s.plan?.size, next = actions.editMe(s, { carbsOk: true }); update(open === 'plan' ? { ...next, plan: makePlan(next, { size }) } : next); say('Saved'); },
  had: (d) => { update(actions.had(s, d.v)); say('Saved'); },
  checkin: (d) => { update(actions.checkIn(s, d.v)); },
  addplan: () => { const n = s.plan.ids.length; update({ ...actions.startCare(withMeals(s, s.plan.ids, s.plan.extras)), plan: null, open: null, tab: 'basket' }); say(`${n} meals added to your basket`); },
  lane: (d) => { scrolls = {}; update(patch('meal', { ...fresh().meal, ...JSON.parse(d.more) })); main.scrollTop = 0; },
  cuisine: (d) => { update(patch('meal', { cuisine: d.v, all: d.v === 'All' ? false : s.meal.all })); main.scrollTop = 0; $(`.tabs2 [data-v="${d.v}"]`).scrollIntoView({ inline: 'center', block: 'nearest' }); },
  chip: (d) => update(patch('meal', { chips: s.meal.chips.includes(d.v) ? s.meal.chips.filter((c) => c !== d.v) : [...s.meal.chips, d.v] })),
  showall: () => update(patch('meal', { showAll: !s.meal.showAll })),
  clearmeals: () => update({ ...s, meal: fresh().meal }),
  serve: (d) => update(actions.serve(s, s.open, Number(d.n))),
  rice: (d) => { const a = adjustOf(s, s.open); update(actions.adjustMeal(s, s.open, { rice: Number(d.v), veg: a.veg })); },
  addveg: (d) => { update(actions.adjustMeal(s, s.open, { veg: { id: $('#f-veg').value, g: Number(d.g) } })); say('Vegetables added'); },
  noveg: () => update(actions.adjustMeal(s, s.open, { veg: null })),
  addmeal: (d, el) => {
    const m = dish(s, s.open), lines = shopping(m, servingsOf(s, m.id), items(), adjustOf(s, m.id)), box = el.getBoundingClientRect();
    lines.filter((l) => (table(s).basket[l.id]?.qty ?? 0) < l.packs).forEach((l, i) => fly(l.id, { left: box.left + box.width / 2 - 46, top: box.top }, i * 100));
    update(actions.addMeal(s, m.id, lines)); say('Ingredients added to your basket');
  },
  aisle: (d) => { update({ ...s, shop: { ...s.shop, aisle: d.v, q: '' } }); main.scrollTop = 0; $(`.tabs2 [data-v="${d.v}"]`).scrollIntoView({ inline: 'center', block: 'nearest' }); },
  clearshop: () => update({ ...s, shop: { ...fresh().shop, picked: true } }),
  pickshop: (d) => { update({ ...actions.editMe(s, { store: d.id }), shop: { ...fresh().shop, picked: true } }); main.scrollTop = 0; main.focus({ preventScroll: true }); },
  changeshop: () => { update(patch('shop', { picked: false, asked: true })); main.scrollTop = 0; main.focus({ preventScroll: true }); },
  plus: (d, el) => { if (s.tab !== 'basket') fly(d.id, (el.closest('.tag') ?? el).getBoundingClientRect()); qty(d.id, 1); },
  sub: (d) => qty(d.id, -1),
  got: (d) => update(actions.got(s, d.id)), cleargot: () => update(actions.clearGot(s)), cooked: (d) => { update(actions.cooked(s, d.id)); say('Saved to what you’ve eaten'); },
  ate: () => { update(actions.ate(s, s.open)); say('Saved to what you’ve eaten'); },
  forget: (d) => update(actions.forgetMeal(s, d.id)),
  store: (d) => update(actions.editMe(s, { store: d.id })),
  item: (d) => openSheet(() => itemSheet(s, d.id)),
  sheet: () => openSheet(() => cookSheet(s)), shut,
  newrecipe: () => startRecipe(), editrecipe: () => startRecipe(dish(s, s.open)),
  dropfood: (d) => { delete recipe.g[d.id]; foods(); $('#ra').focus({ preventScroll: true }); },
  delrecipe: (d, el) => { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = 'Tap again to delete'; return; } const id = recipe.id; shut(); update(actions.deleteOwn(s, id)); },
  join: (d) => { update(actions.answerJoin(s, d.id, !!d.yes)); say(d.yes ? 'Added to your table' : 'Declined'); },
  leave: () => update(actions.leaveTable(s)),
  delask: (d) => update(actions.deleteAsk(s, d.id)), skipidea: (d) => update(actions.answerIdea(s, d.id)),
  idea: (d) => update({ ...actions.answerIdea(s, d.id), tab: 'meals', open: d.meal }),
  dtab: (d) => update(patch('desk', { tab: d.v, report: null })), stock: (d) => update(actions.toggleStock(s, d.id)),
  openask: (d) => update(patch('desk', { open: d.id })),
};
function qty(id, n) {
  update(actions.add(s, id, n));
  if (sheetNow) { const a = document.activeElement; openSheet(sheetNow); (twin(a) ?? sheetEl.querySelector(`[data-do=plus][data-id="${id}"]`))?.focus({ preventScroll: true }); }
  say(`${find(items(), id).name}, ${table(s).basket[id]?.qty ?? 0} in basket`);
}
const foods = () => { $('#foods').innerHTML = recipeRows(recipe); $('#live').innerHTML = recipeLive(recipe); };

document.addEventListener('click', (e) => { const el = e.target.closest('[data-do]'); if (el) DO[el.dataset.do]?.(el.dataset, el); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
document.addEventListener('toggle', (e) => { if (e.target.dataset?.sec) { if (e.target.open) s = { ...s, edit: e.target.dataset.sec }; else if (s.edit === e.target.dataset.sec) s = { ...s, edit: null }; } }, true);

/** Setup and profile fields share names with the person they edit. */
function field(el) {
  const multi = el.type === 'checkbox', v = multi ? [...document.getElementsByName(el.name)].filter((x) => x.checked).map((x) => x.value) : ['time', 'budget'].includes(el.name) ? Number(el.value) : el.name === 'code' ? el.value.trim().toUpperCase() : el.value;
  if (s.screen === 'setup') return actions.editDraft(s, { [el.name]: v });
  if (el.name === 'budget' && !(v >= 50)) { $('#e-budget').textContent = 'Enter at least ₱50'; return s; }
  return actions.editMe(s, { [el.name]: v });
}
const FIELD = ['age', 'goal', 'allergies', 'avoid', 'condition', 'medicine', 'triggers', 'time', 'kitchen', 'name', 'budget', 'code'];
document.addEventListener('change', (e) => {
  const el = e.target;
  if (FIELD.includes(el.name)) { update(field(el), { quiet: ['name', 'code', 'budget'].includes(el.name) }); return; }
  if (el.dataset.set) { const [a, b] = el.dataset.set.split('.'); update(b ? patch(a, { [b]: el.value }) : { ...s, [a]: el.value }); return; }
  if (el.id === 'ra' && el.value) { recipe.g[el.value] ??= { veg: 80, protein: 100, carb: 160, flavor: 5 }[FOODS[el.value].p]; el.value = ''; $('#e-ra').textContent = ''; foods(); return; }
  if (el.dataset.price) { update(actions.setPrice(s, el.dataset.price, Number(el.value)), { quiet: true }); return; }
  if (el.dataset.deal) { update(actions.setDeal(s, el.dataset.deal, Math.min(500, Number(el.value))), { quiet: true }); return; }
  if (el.id === 'csvfile' && el.files[0]) el.files[0].text().then(csv);
});
document.addEventListener('input', (e) => {
  const el = e.target, err = el.id && $(`#e-${el.id}`);
  if (err && el.value) err.textContent = '';
  if (el.dataset.find) {
    s = patch(el.dataset.find, { q: el.value }); save(s);
    if (el.dataset.find === 'meal' && !el.value) { const at = el.selectionStart; render(); $('#mq').focus(); $('#mq').setSelectionRange(at, at); return; }
    $('#results').innerHTML = { meal: mealResults, shop: shopResults, desk: deskRows }[el.dataset.find](s); $('.aisles')?.remove(); return;
  }
  if (el.dataset.gram) { recipe.g[el.dataset.gram] = Number(el.value); $('#live').innerHTML = recipeLive(recipe); }
  if (recipe && el.id === 'rn') recipe.name = el.value;
  if (recipe && el.id === 'rt') recipe.time = el.value;
  if (['name', 'code', 'budget'].includes(el.name) && s.screen === 'setup') { s = field(el); save(s); }
});
function csv(text) { const r = parsePrices(text, s.grocer.extra); update({ ...actions.importPrices(s, r), desk: { ...s.desk, report: { count: r.count, errors: r.errors } } }); }

const SUBMIT = {
  setup: () => { if (errors({ name: '', budget: '', code: '', ...setupErrors(s) })) return; update(s.step < 5 ? { ...s, step: s.step + 1 } : actions.createProfile(s)); if (s.screen === 'app') say(`Welcome, ${me(s).name}`); },
  recipe: () => {
    const name = $('#rn').value.trim(), time = Number($('#rt').value), g = Object.entries(recipe.g);
    const plateOk = shares({ own: 1, g: recipe.g }).some((x) => x > 0);
    if (errors({ rn: name ? '' : 'Give your recipe a name', rt: time >= 1 && time <= 600 ? '' : 'Enter 1 to 600', ra: !g.length ? 'Add at least one ingredient' : g.some(([, v]) => !(v > 0 && v <= 1000)) ? 'Use 1 to 1,000 grams for each' : plateOk ? '' : 'Add a vegetable, protein or carb' })) return;
    const d = { id: recipe.id ?? `own-${Date.now()}`, by: s.me, own: 1, name, time: Math.round(time), c: $('#rc').value, g: recipe.g };
    shut(); update({ ...actions.saveOwn(s, d), tab: 'meals', open: d.id }); say(`${name} saved`);
  },
  ask: (f) => {
    const text = $('#at').value.trim(), teen = me(s).age === '13', ok = !teen || $('#guardian-yes').checked;
    if (errors({ at: text ? '' : 'Write your question', guardian: ok ? '' : 'Tell a parent or guardian first' })) return;
    const details = Object.fromEntries([...f.querySelectorAll('[data-detail]')].filter((x) => x.value.trim()).map((x) => [x.dataset.detail, x.value.trim()]));
    update(actions.ask(s, { text, health: $('#share-health').checked, basket: $('#share-basket').checked, details, guardian: teen && ok })); main.scrollTop = 0; say('Question sent');
  },
  reply: () => { const text = $('#rtext').value.trim(); if (errors({ rtext: text ? '' : 'Write a reply first' })) return; const id = s.desk.open ?? s.asks.at(-1).id; update(actions.reply(s, id, text, $('#ridea').value, { found: $('#rfound').value.trim(), watch: $('#rwatch').value.trim(), again: $('#ragain').value })); say('Reply sent'); },
  joinform: () => { const code = $('#joincode').value.trim().toUpperCase(), t = s.tables.find((x) => x.code === code); if (errors({ joincode: !t ? 'We can’t find that code' : t.members.includes(s.me) ? 'That’s your own code' : '' })) return; update(actions.askToJoin(s, s.me, code)); $('#e-joincode').textContent = 'Request sent. They’ll see it in their You tab.'; },
  csv: () => csv($('#csvtext').value),
};
document.addEventListener('submit', (e) => { e.preventDefault(); SUBMIT[e.target.id]?.(e.target); });

render();
if (s.open && s.tab === 'meals' && $('#plate')) $('#plate').innerHTML = plate(shares(dish(s, s.open), adjustOf(s, s.open)));
if (s.screen === 'role' && !still()) { $('#app').insertAdjacentHTML('beforeend', opening()); const o = $('#open'); const end = () => o.remove(); o.addEventListener('click', end); setTimeout(end, 2300); }
export { whole };
