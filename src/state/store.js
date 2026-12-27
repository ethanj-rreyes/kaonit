// App state: a plain object, changed only through these actions. Saved in the browser when it can be.
import { STORES } from '../data/catalog.js';
import { addSwap } from '../domain/basket.js';
import { mergeCatalog } from '../domain/catalogImport.js';

const KEY = 'household-basket-v2';
const copy = (x) => JSON.parse(JSON.stringify(x));

export const newMember = (id, name) => ({ id, name, activity: 'usual', goal: 'none', allergies: [], condition: 'none', triggers: [] });

export function demoState() {
  return {
    signedIn: false, role: 'household', tab: 'meals', viewer: 'trisha', open: null,
    household: {
      budget: 3000, maxMinutes: 40, tools: ['stove', 'rice cooker'],
      members: [
        { ...newMember('trisha', 'Trisha'), activity: 'active', goal: 'protein' },
        { ...newMember('marco', 'Marco'), condition: 'diabetes' },
      ],
    },
    storeId: 'sunrise', storeAccount: 'sunrise', stores: copy(STORES),
    plan: { tinola: 2, tokwa: 2, tilapia: 1 }, swaps: {}, have: ['oil', 'patis', 'toyo'],
    bundles: { sunrise: { tilapia: 20 } }, consult: null, notice: '',
  };
}

const omit = (obj, key) => Object.fromEntries(Object.entries(obj).filter(([k]) => k !== key));
const activeStore = (s) => (s.role === 'store' ? s.storeAccount : s.storeId);
const editStore = (s, fn) => ({ ...s, stores: s.stores.map((x) => (x.id === activeStore(s) ? { ...x, items: fn(x.items) } : x)) });
const editHousehold = (s, patch) => ({ ...s, household: { ...s.household, ...patch } });

export const actions = {
  set: (s, patch) => ({ ...s, ...patch }),
  // A store account works on its own shelves, so signing in also points the store screen at them.
  signIn: (s, role, id) => ({ ...s, signedIn: true, role, tab: 'meals', open: null, notice: '', ...(role === 'household' && { viewer: id }), ...(role === 'store' && { storeAccount: id }) }),
  setHousehold: editHousehold,
  setBudget: (s, budget) => ({ ...s, household: { ...s.household, budget: Math.max(0, Number(budget) || 0) } }),
  setMember: (s, id, patch) => editHousehold(s, { members: s.household.members.map((m) => (m.id === id ? { ...m, ...patch } : m)) }),
  addMember: (s, name) => editHousehold(s, { members: [...s.household.members, newMember(`m${Date.now()}`, name)] }),
  removeMember: (s, id) => {
    if (s.household.members.length < 2) return s;
    const members = s.household.members.filter((m) => m.id !== id);
    return { ...editHousehold(s, { members }), consult: s.consult?.by === id ? null : s.consult, viewer: s.viewer === id ? members[0].id : s.viewer };
  },
  cook: (s, id, times) => ({ ...s, plan: times > 0 ? { ...s.plan, [id]: Math.min(7, times) } : omit(s.plan, id) }),
  swap: (s, id, from, to) => ({ ...s, swaps: { ...s.swaps, [id]: addSwap(s.swaps[id], from, to) } }),
  toggleHave: (s, food) => ({ ...s, have: s.have.includes(food) ? s.have.filter((f) => f !== food) : [...s.have, food] }),
  // Consulting is optional and started by one person, whose health details are the only ones shared.
  ask: (s, by, question) => ({ ...s, consult: { by, question, reply: '', ideas: [] } }),
  reply: (s, reply) => (s.consult ? { ...s, consult: { ...s.consult, reply } } : s),
  // A dietitian proposes; the plan changes only when the household accepts.
  suggest: (s, id, from, to) => (s.consult ? { ...s, consult: { ...s.consult, ideas: [...s.consult.ideas.filter((i) => !(i.id === id && i.from === from)), { id, from, to }] } } : s),
  answerIdea: (s, id, from, accept) => {
    const idea = s.consult?.ideas.find((i) => i.id === id && i.from === from);
    if (!idea) return s;
    const next = { ...s, consult: { ...s.consult, ideas: s.consult.ideas.filter((i) => i !== idea) } };
    return accept ? actions.swap(next, id, from, idea.to) : next;
  },
  endConsult: (s) => ({ ...s, consult: null }),
  setItem: (s, itemId, patch) => editStore(s, (items) => items.map((i) => (i.id === itemId ? { ...i, ...patch } : i))),
  addItems: (s, incoming) => editStore(s, (items) => mergeCatalog(items, incoming)),
  setBundle: (s, id, off) => {
    const at = activeStore(s), mine = s.bundles[at] ?? {};
    return { ...s, bundles: { ...s.bundles, [at]: off > 0 ? { ...mine, [id]: off } : omit(mine, id) } };
  },
};

export function load() {
  try { return { ...demoState(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return demoState(); }
}
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep working without saving */ }
}
