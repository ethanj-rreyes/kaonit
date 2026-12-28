// App state: a plain object, changed only through these actions. Saved in the browser when it can be.
import { EATEN, PEOPLE, TABLES, GROCER, blank } from '../data/people.js';
import { RECIPES } from '../data/recipes.js';
import { GROUPS } from '../data/rules.js';
import { DAY, entry } from '../domain/diary.js';
import { baseline, needsDoctor } from '../domain/care.js';
import { blocks } from '../domain/fit.js';
import { DEFAULT_ADJUST, serving } from '../domain/meals.js';

const KEY = 'kaonit-v3';
const copy = (x) => JSON.parse(JSON.stringify(x));
const omit = (o, k) => Object.fromEntries(Object.entries(o).filter(([x]) => x !== k));

const eaten = (now = Date.now()) => EATEN.map(([by, id, days]) => entry(RECIPES.find((d) => d.id === id), by, DEFAULT_ADJUST, now - days * DAY));

export const fresh = () => copy({
  log: eaten(), care: {},
  role: null, me: null, screen: 'role', tab: 'meals', open: null, plan: null, via: null, sheet: null, draft: null, step: 0,
  people: PEOPLE, tables: TABLES, grocer: GROCER, own: [], asks: [], adjust: {}, servings: {},
  meal: { q: '', cuisine: 'All', main: '', sort: '', chips: [], all: false }, shop: { q: '', aisle: 'All', sort: '', max: '', picked: false },
  desk: { tab: 'products', q: '', open: null, report: null },
});

export const me = (s) => s.people.find((p) => p.id === s.me);
export const table = (s, id = s.me) => s.tables.find((t) => t.members.includes(id));
export const storeOf = (s, p = me(s)) => (p?.store === s.grocer.id ? s.grocer : null);
/** Our recipes plus this person's own. Nobody else's own recipes. */
export const dishes = (s, id = s.me) => [...RECIPES, ...s.own.filter((d) => d.by === id)];
export const dish = (s, id) => RECIPES.find((d) => d.id === id) ?? s.own.find((d) => d.id === id);
/** Half a cup of rice is the starting point for diabetes, one cup for everyone else. On diabetes medicine it stays at one until a doctor agrees. */
export const adjustOf = (s, id, p = me(s)) => {
  const hold = p && needsDoctor(p), a = s.adjust[`${p?.id}:${id}`] ?? { ...DEFAULT_ADJUST, rice: p?.condition === 'diabetes' && !hold ? 0.5 : 1 };
  return hold ? { ...a, rice: 1 } : a; // even if a smaller amount was saved before
};
export const servingsOf = (s, id) => s.servings[id] ?? table(s)?.members.length ?? 1;

const editTable = (s, fn, id = s.me) => ({ ...s, tables: s.tables.map((t) => (t.members.includes(id) ? fn(t) : t)) });
const editPerson = (s, id, patch) => ({ ...s, plan: null, people: s.people.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
const newCode = (s, random) => { let c; do c = `KOI-${100 + Math.floor(random() * 900)}`; while (s.tables.some((t) => t.code === c)); return c; };
const soloTable = (s, id, random) => ({ code: newCode(s, random), members: [id], requests: [], basket: {}, meals: {}, got: [] });

export const actions = {
  set: (s, patch) => ({ ...s, ...patch }),
  signIn: (s, role, id = null) => ({ ...s, role, me: id, screen: 'app', tab: 'meals', open: null, plan: null, via: null, sheet: null, meal: fresh().meal, shop: fresh().shop }),
  signOut: (s) => ({ ...s, role: null, me: null, screen: 'role', open: null, sheet: null }),
  startProfile: (s) => ({ ...s, screen: 'setup', step: 0, draft: { ...copy(blank), code: '' } }),
  editDraft: (s, patch) => ({ ...s, draft: { ...s.draft, ...patch } }),
  /** Creates the account with its own table. A friend code only sends a request: the friend decides. */
  createProfile: (s, id = `p${Date.now()}`, random = Math.random) => {
    const { code, ...person } = s.draft;
    const own = soloTable(s, id, random);
    let next = { ...s, people: [...s.people, { ...person, id, name: person.name.trim() }], tables: [...s.tables, own], draft: null, step: 0 };
    if (code) next = actions.askToJoin(next, id, code);
    return actions.signIn(next, 'home', id);
  },
  editMe: (s, patch) => editPerson(s, s.me, 'medicine' in patch || 'condition' in patch ? { carbsOk: false, ...patch } : patch),
  startCare: (s, now = Date.now()) => ({ ...s, care: { ...s.care, [s.me]: baseline(s.log, me(s), now) } }),
  checkIn: (s, check) => ({ ...s, care: { ...s.care, [s.me]: { ...s.care[s.me], check } } }),
  askToJoin: (s, id, code) => ({ ...s, tables: s.tables.map((t) => (t.code === code && !t.members.includes(id) && !t.requests.includes(id) ? { ...t, requests: [...t.requests, id] } : t)) }),
  answerJoin: (s, id, yes) => {
    const mine = table(s), theirs = table(s, id);
    if (!mine?.requests.includes(id)) return s;
    const tables = s.tables.map((t) => (t === mine ? { ...t, requests: t.requests.filter((r) => r !== id), members: yes ? [...t.members, id] : t.members } : t));
    if (!yes) return { ...s, tables };
    // They bring their basket along and leave their old table.
    return { ...s, tables: tables.map((t) => {
      if (t.code === mine.code) { const b = { ...t.basket }; if (theirs?.members.length === 1) for (const [k, l] of Object.entries(theirs.basket)) b[k] = { qty: (b[k]?.qty ?? 0) + l.qty, by: b[k]?.by ?? id }; return { ...t, basket: b }; }
      return t.code === theirs?.code ? { ...t, members: t.members.filter((m) => m !== id) } : t;
    }).filter((t) => t.members.length) };
  },
  leaveTable: (s, random = Math.random) => {
    if (table(s).members.length < 2) return s;
    const next = editTable(s, (t) => ({ ...t, members: t.members.filter((m) => m !== s.me) }));
    return { ...next, tables: [...next.tables, soloTable(next, s.me, random)] };
  },

  add: (s, id, qty = 1) => editTable(s, (t) => {
    const now = (t.basket[id]?.qty ?? 0) + qty;
    return { ...t, got: t.got.filter((g) => g !== id), basket: now > 0 ? { ...t.basket, [id]: { qty: Math.min(99, now), by: t.basket[id]?.by ?? s.me } } : omit(t.basket, id) };
  }),
  /** Adds a meal and tops the basket up to what it needs, so adding twice doesn't double. */
  addMeal: (s, id, lines) => {
    let next = editTable(s, (t) => ({ ...t, meals: { ...t.meals, [id]: servingsOf(s, id) } }));
    for (const l of lines) { const have = table(next).basket[l.id]?.qty ?? 0; if (have < l.packs) next = actions.add(next, l.id, l.packs - have); }
    return next;
  },
  /** Takes a meal off the week and logs a serving for everyone at the table who can eat it. */
  cooked: (s, id, at = Date.now()) => {
    const d = dish(s, id), ate = d ? s.people.filter((p) => table(s).members.includes(p.id) && !blocks(d, p).length) : [];
    return editTable({ ...s, log: [...s.log, ...ate.map((p) => entry(d, p.id, adjustOf(s, id, p), at))] }, (t) => ({ ...t, meals: omit(t.meals, id) }));
  },
  ate: (s, id, at = Date.now()) => ({ ...s, log: [...s.log, entry(dish(s, id), s.me, adjustOf(s, id), at)] }),
  /** Food eaten outside a recipe. It counts toward food groups only. */
  had: (s, group, at = Date.now()) => ({ ...s, log: [...s.log, { id: `${s.me}-${group}-${at}`, by: s.me, name: GROUPS[group], at, side: true, groups: [group] }] }),
  forgetMeal: (s, id) => ({ ...s, log: s.log.filter((e) => e.id !== id || e.by !== s.me) }),
  got: (s, id) => editTable(s, (t) => ({ ...t, got: t.got.includes(id) ? t.got.filter((g) => g !== id) : [...t.got, id] })),
  clearGot: (s) => editTable(s, (t) => ({ ...t, got: [], basket: Object.fromEntries(Object.entries(t.basket).filter(([id]) => !t.got.includes(id))) })),
  adjustMeal: (s, id, patch) => ({ ...s, adjust: { ...s.adjust, [`${s.me}:${id}`]: { ...adjustOf(s, id), ...patch } } }),
  serve: (s, id, n) => ({ ...s, servings: { ...s.servings, [id]: Math.min(10, Math.max(1, n)) } }),
  saveOwn: (s, d) => ({ ...s, own: s.own.some((x) => x.id === d.id) ? s.own.map((x) => (x.id === d.id ? d : x)) : [...s.own, d] }),
  deleteOwn: (s, id) => ({ ...editTable(s, (t) => ({ ...t, meals: omit(t.meals, id) })), own: s.own.filter((d) => d.id !== id), open: null }),

  /** A question carries only what the asker ticked. Tablemates' details are never included. */
  ask: (s, { text, health, basket, details, guardian }, id = `q${Date.now()}`) => {
    const p = me(s), t = table(s);
    const shared = { ...(health && { goal: p.goal, condition: p.condition, medicine: p.medicine, allergies: p.allergies, avoid: p.avoid, triggers: p.triggers }), ...(basket && { basket: Object.fromEntries(Object.entries(t.basket).filter(([, l]) => l.by === s.me).map(([k, l]) => [k, l.qty])), meals: Object.keys(t.meals).filter((m) => dish(s, m)) }) };
    return { ...s, asks: [...s.asks, { id, by: s.me, name: p.name, age: p.age, text, details, guardian: !!guardian, shared, carbs: basket ? Object.fromEntries(Object.keys(t.meals).filter((m) => dish(s, m)).map((m) => [m, serving(dish(s, m), adjustOf(s, m)).carbs])) : {}, reply: '', idea: null }] };
  },
  /** found: the nutrition problem, watch: what to check, again: weeks until the next check. Only a dietitian fills these in. */
  reply: (s, id, reply, idea, { found = '', watch = '', again = '' } = {}) => ({ ...s, asks: s.asks.map((a) => (a.id === id ? { ...a, reply, idea: idea || null, found, watch, again } : a)) }),
  answerIdea: (s, id) => ({ ...s, asks: s.asks.map((a) => (a.id === id ? { ...a, idea: null } : a)) }),
  deleteAsk: (s, id) => ({ ...s, asks: s.asks.filter((a) => a.id !== id) }),

  setPrice: (s, id, price) => ({ ...s, grocer: { ...s.grocer, prices: price > 0 ? { ...s.grocer.prices, [id]: price } : omit(s.grocer.prices, id), extra: s.grocer.extra.map((x) => (x.id === id && price > 0 ? { ...x, per: x.per * (price / x.price), price } : x)) } }),
  toggleStock: (s, id) => ({ ...s, grocer: { ...s.grocer, out: s.grocer.out.includes(id) ? s.grocer.out.filter((x) => x !== id) : [...s.grocer.out, id] } }),
  setDeal: (s, id, off) => ({ ...s, grocer: { ...s.grocer, deals: off > 0 ? { ...s.grocer.deals, [id]: off } : omit(s.grocer.deals, id) } }),
  importPrices: (s, r) => ({ ...s, grocer: { ...s.grocer, prices: { ...s.grocer.prices, ...r.prices }, extra: [...s.grocer.extra, ...r.added], out: [...new Set([...s.grocer.out.filter((id) => !(id in r.prices)), ...r.out])] } }),
};

export function load() {
  try { const saved = JSON.parse(localStorage.getItem(KEY)); return saved ? { ...fresh(), ...saved, sheet: null } : fresh(); } catch { return fresh(); }
}
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep working without saving */ }
}
