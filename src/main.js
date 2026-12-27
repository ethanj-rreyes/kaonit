// Wires events to actions and redraws. Screens return HTML strings; state changes go through actions only.
import { APP } from './config.js';
import { actions, demoState, load, save } from './state/store.js';
import { parseCatalog } from './domain/catalogImport.js';
import { householdView } from './ui/household.js';
import { storeView } from './ui/storeView.js';
import { dietitianView } from './ui/dietitian.js';
import { food } from './ui/dom.js';
import { menu, tabBar, topBar, welcome } from './ui/shell.js';

const VIEWS = { household: householdView, store: storeView, dietitian: dietitianView };
const $ = (id) => document.getElementById(id);
const main = $('main');
let menuOpen = false;
let state = load();

const toggle = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
const member = (id) => state.household.members.find((m) => m.id === id);
const toTop = () => { $('scroll').scrollTo(0, 0); scrollTo(0, 0); };
const go = (patch) => { update(actions.set(state, patch)); toTop(); };

const CLICK = {
  signIn: (role, id) => { menuOpen = false; update(actions.signIn(state, role, id)); toTop(); },
  signOut: () => { menuOpen = false; go({ signedIn: false }); },
  menu: (on) => { menuOpen = on; draw(); (on ? $('sheet').querySelector('.icon-btn') : document.querySelector('.me'))?.focus(); },
  tab: (tab) => go({ tab, open: null }),
  open: (open) => go({ open }),
  starter: (q) => { const box = $('q'); box.value = q; box.focus(); },
  answerIdea: (id, from, accept) => update(actions.answerIdea(state, id, from, accept)),
  endConsult: () => update(actions.endConsult(state)),
  reset: () => { menuOpen = false; const { signedIn, role, viewer, storeAccount } = state, fresh = demoState(); const known = fresh.household.members.some((m) => m.id === viewer); update({ ...fresh, signedIn, role, storeAccount, viewer: known ? viewer : fresh.viewer }); toTop(); },
  cook: (id, n) => update(actions.cook(state, id, n)),
  have: (f) => update(actions.toggleHave(state, f)),
  swap: (id, from, to) => update(actions.swap(state, id, from, to)),
  swapAll: (ids, from, to) => update(ids.reduce((s, id) => actions.swap(s, id, from, to), state)),
  tool: (t) => update(actions.setHousehold(state, { tools: toggle(state.household.tools, t) })),
  allergy: (id, a) => update(actions.setMember(state, id, { allergies: toggle(member(id).allergies, a) })),
  trigger: (id, t) => update(actions.setMember(state, id, { triggers: toggle(member(id).triggers, t) })),
  removeMember: (id) => update(actions.removeMember(state, id)),
};
const CHANGE = {
  store: (el) => update(actions.set(state, { storeId: el.value, notice: '' })),
  budget: (el) => update(actions.setBudget(state, el.value)),
  mins: (el) => update(actions.setHousehold(state, { maxMinutes: Number(el.value) })),
  member: (el, id, key) => update(actions.setMember(state, id, { [key]: el.value })),
  price: (el, id) => update(Number(el.value) > 0 ? actions.setItem(state, id, { price: Number(el.value) }) : state),
  stock: (el, id) => update(actions.setItem(state, id, { stock: el.checked })),
  bundle: (el, id) => update(actions.setBundle(state, id, Math.max(0, Number(el.value) || 0))),
  suggest: (el, id) => { if (el.value) update(actions.suggest(state, id, ...el.value.split('>'))); },
};
const SUBMIT = {
  addItem: (data, f) => update(actions.addItems(state, [{ id: `${f}-own`, food: f, name: `${food(f)}, added by you`, pack: Number(data.get('pack')), price: Number(data.get('price')), stock: true }])),
  addMember: (data) => { const name = data.get('name').trim(); if (name) update(actions.addMember(state, name)); },
  ask: (data) => { const q = data.get('question').trim(); if (q) update(actions.ask(state, state.viewer, q)); },
  reply: (data) => update(actions.reply(state, data.get('reply').trim())),
  importCsv: (data) => {
    const { items, errors } = parseCatalog(data.get('csv'));
    const notice = [`${items.length} item${items.length === 1 ? '' : 's'} added.`, ...errors].join(' ');
    update(actions.set(actions.addItems(state, items), { notice }));
  },
};

function update(next) { state = next; save(state); draw(); }

function draw() {
  const focused = document.activeElement?.id, on = state.signedIn;
  // The household app is a phone app. Store and dietitian work at a desk, so they use the full window.
  document.body.dataset.frame = on && state.role !== 'household' ? 'desk' : 'phone';
  $('bar').innerHTML = on ? topBar(state) : '';
  $('tabs').innerHTML = on ? tabBar(state) : '';
  $('sheet').innerHTML = on && menuOpen ? menu(state) : '';
  for (const id of ['bar', 'scroll', 'tabs']) $(id).inert = on && menuOpen;
  main.innerHTML = on ? VIEWS[state.role](state) : welcome(state);
  if (focused) $(focused)?.focus({ preventScroll: true });
}

const args = (el) => JSON.parse(el.dataset.args || '[]');
document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) CLICK[el.dataset.act](...args(el)); });
document.addEventListener('change', (e) => { const el = e.target.closest('[data-change]'); if (el) CHANGE[el.dataset.change](el, ...args(el)); });
document.addEventListener('submit', (e) => { const el = e.target.closest('[data-submit]'); if (el) { e.preventDefault(); SUBMIT[el.dataset.submit](new FormData(el), ...args(el)); } });

document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) CLICK.menu(false); });
document.title = APP.name;
draw();
