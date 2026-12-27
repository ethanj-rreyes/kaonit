// Wires events to actions and redraws. Screens return HTML strings; state changes go through actions only.
import { APP } from './config.js';
import { actions, demoState, load, save } from './state/store.js';
import { parseCatalog } from './domain/catalogImport.js';
import { householdView } from './ui/household.js';
import { storeView } from './ui/storeView.js';
import { dietitianView } from './ui/dietitian.js';
import { food } from './ui/dom.js';
import { icon } from './ui/icons.js';

const VIEWS = { household: householdView, store: storeView, dietitian: dietitianView };
const main = document.getElementById('main');
let state = load();

const toggle = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
const member = (id) => state.household.members.find((m) => m.id === id);
const toTop = () => { document.getElementById('scroll').scrollTo(0, 0); scrollTo(0, 0); };
const go = (patch) => { update(actions.set(state, patch)); toTop(); };

const CLICK = {
  role: (role) => go({ role, notice: '' }),
  tab: (tab) => go({ tab }),
  focus: (focus) => go({ focus }),
  askTab: () => { update(actions.set(state, { tab: 'basket' })); document.getElementById('ask').scrollIntoView({ block: 'start' }); document.getElementById('q')?.focus({ preventScroll: true }); },
  endConsult: () => update(actions.endConsult(state)),
  reset: () => { update({ ...demoState(), role: state.role, view: state.view }); toTop(); },
  view: () => go({ view: state.view === 'phone' ? 'wide' : 'phone' }),
  viewer: (viewer) => update(actions.set(state, { viewer })),
  cook: (id, n) => update(actions.cook(state, id, n)),
  have: (f) => update(actions.toggleHave(state, f)),
  swap: (id, from, to) => update(actions.swap(state, id, from, to)),
  swapAll: (ids, from, to) => update(ids.reduce((s, id) => actions.swap(s, id, from, to), state)),
  tool: (t) => update(actions.setHousehold(state, { tools: toggle(state.household.tools, t) })),
  allergy: (id, a) => update(actions.setMember(state, id, { allergies: toggle(member(id).allergies, a) })),
  trigger: (id, t) => update(actions.setMember(state, id, { triggers: toggle(member(id).triggers, t) })),
  removeMember: (id) => update(actions.removeMember(state, id)),
  unreview: (id) => { const { [id]: _, ...reviews } = state.reviews; update(actions.set(state, { reviews })); },
};
const CHANGE = {
  store: (el) => update(actions.set(state, { storeId: el.value, notice: '' })),
  budget: (el) => update(actions.setBudget(state, el.value)),
  mins: (el) => update(actions.setHousehold(state, { maxMinutes: Number(el.value) })),
  member: (el, id, key) => update(actions.setMember(state, id, { [key]: el.value })),
  price: (el, id) => update(Number(el.value) > 0 ? actions.setItem(state, id, { price: Number(el.value) }) : state),
  stock: (el, id) => update(actions.setItem(state, id, { stock: el.checked })),
  bundle: (el, id) => update(actions.setBundle(state, id, Math.max(0, Number(el.value) || 0))),
  dietSwap: (el, id) => { if (el.value) update(actions.swap(state, id, ...el.value.split('>'))); },
};
const SUBMIT = {
  addItem: (data, f) => update(actions.addItems(state, [{ id: `${f}-own`, food: f, name: `${food(f)}, added by you`, pack: Number(data.get('pack')), price: Number(data.get('price')), stock: true }])),
  addMember: (data) => { const name = data.get('name').trim(); if (name) update(actions.addMember(state, name)); },
  ask: (data) => { const q = data.get('question').trim(); if (q) update(actions.ask(state, state.viewer, q)); },
  reply: (data) => update(actions.reply(state, data.get('reply').trim())),
  review: (data, id) => update(actions.review(state, id, { status: 'approved', note: data.get('note').trim() })),
  importCsv: (data) => {
    const { items, errors } = parseCatalog(data.get('csv'));
    const notice = [`${items.length} item${items.length === 1 ? '' : 's'} added.`, ...errors].join(' ');
    update(actions.set(actions.addItems(state, items), { notice }));
  },
};

function update(next) { state = next; save(state); draw(); }

function draw() {
  const focused = document.activeElement?.id;
  document.body.dataset.view = state.view;
  document.body.dataset.roleNow = state.role;
  document.getElementById('view').innerHTML = state.view === 'phone' ? `${icon('monitor')}Wide view` : `${icon('smartphone')}Phone view`;
  main.innerHTML = VIEWS[state.role](state);
  document.querySelectorAll('[data-role]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.role === state.role)));
  if (focused) document.getElementById(focused)?.focus({ preventScroll: true });
}

const args = (el) => JSON.parse(el.dataset.args || '[]');
document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) CLICK[el.dataset.act](...args(el)); });
document.addEventListener('change', (e) => { const el = e.target.closest('[data-change]'); if (el) CHANGE[el.dataset.change](el, ...args(el)); });
document.addEventListener('submit', (e) => { const el = e.target.closest('[data-submit]'); if (el) { e.preventDefault(); SUBMIT[el.dataset.submit](new FormData(el), ...args(el)); } });

document.querySelectorAll('[data-icon]').forEach((el) => { el.outerHTML = icon(el.dataset.icon); });
document.querySelectorAll('[data-app-name]').forEach((el) => { el.textContent = APP.name; });
document.querySelector('[data-app-tagline]').textContent = APP.tagline;
draw();
