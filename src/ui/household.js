import { RECIPES } from '../data/recipes.js';
import { CONDITIONS, TRIGGERS } from '../data/rules.js';
import { applySwaps, portionFor } from '../domain/portions.js';
import { blockers, GOAL_LABELS, isReferred, plannedMembers, reasonsFor, recommend, visibleTo } from '../domain/recommend.js';
import { buildBasket, cheaperSwaps, costPerPerson, safeSubstitutes } from '../domain/basket.js';
import { button, esc, food, grams, iconButton, peso, plural, reasonList, select, sourceLink, toggle } from './dom.js';
import { icon } from './icons.js';
import { comparePlates, plate } from './plate.js';
import { DIETITIAN } from '../config.js';

export const storeOf = (s, id = s.storeId) => s.stores.find((x) => x.id === id);
export const basketInput = (s) => ({
  plan: s.plan, recipes: RECIPES, members: s.household.members, swaps: s.swaps,
  items: storeOf(s).items, have: s.have, bundles: s.bundles[s.storeId] ?? {},
});
export const recipeNow = (s, id) => applySwaps(RECIPES.find((r) => r.id === id), s.swaps[id]);
export const mealName = (s, id) => {
  const swaps = Object.entries(s.swaps[id] ?? {});
  return RECIPES.find((r) => r.id === id).name + (swaps.length ? ` (swapped in: ${swaps.map(([, to]) => food(to).replace(/ \(.*/, '').toLowerCase()).join(', ')})` : '');
};

export function householdView(s) {
  const me = s.household.members.find((m) => m.id === s.viewer);
  return { meals: s.open ? detail : meals, basket, ask, home }[s.tab](s, me);
}

const stepper = (s, id) => {
  const n = s.plan[id] ?? 0;
  return n
    ? `<span class="step">${iconButton('cook', [id, n - 1], n === 1 ? 'x' : 'minus', n === 1 ? 'Remove from the week' : 'Cook one less time')}<b>${n}×</b>${iconButton('cook', [id, n + 1], 'plus', 'Cook one more time')}</span>`
    : null;
};
const empty = (title, text, action = '') => `<section class="band empty"><h1>${title}</h1><p>${text}</p>${action}</section>`;

const sum = (plan) => Object.values(plan).reduce((a, b) => a + b, 0);

function meals(s, me) {
  const { shown, hidden } = recommend(RECIPES, s.household, s.swaps), people = plannedMembers(s.household.members);
  if (!people.length) return empty("Let's plan this with a dietitian", 'Everyone at this table needs a plan made by a professional, so no meals are suggested.', button('tab', ['ask'], 'Ask a dietitian', 'main'));
  const items = storeOf(s).items, eater = people.find((m) => m.id === me.id) ?? people[0];
  const row = (recipe, blocked) => mealRow(s, recipe, items, eater, blocked);
  const planned = [...shown, ...hidden].filter((x) => s.plan[x.recipe.id]), more = shown.filter((x) => !s.plan[x.recipe.id]), out = hidden.filter((x) => !s.plan[x.recipe.id]);
  return `<section class="band"><h1>This week</h1>
      <p>${planned.length ? `${plural(sum(s.plan), 'meal')}, ${peso(buildBasket(basketInput(s)).total)} of ${peso(s.household.budget)}` : 'Nothing planned yet. Add a meal below to start.'}</p>
      ${planned.length ? `<ul class="list">${planned.map((x) => row(x.recipe, !!x.blockers)).join('')}</ul>` : ''}</section>
    <section class="band"><h2>More for your table</h2>${more.length ? `<ul class="list">${more.map((x) => row(x.recipe)).join('')}</ul>` : `<p>Nothing else fits right now. More cooking time or another tool opens up more meals.</p>${button('tab', ['home'], 'Change cooking limits')}`}</section>
    ${out.length ? `<section class="band"><details><summary>${icon('chevron-right', 16)}${plural(out.length, 'meal')} left out</summary><ul class="list">${out.map((x) => `<li><span><b>${esc(x.recipe.name)}</b><small>${because(x.blockers, me)}</small></span></li>`).join('')}</ul></details></section>` : ''}`;
}

const because = (blockers, me) => {
  const seen = visibleTo(me.id, blockers).filter((b) => !b.neutral);
  return (seen.length ? seen : [{ text: "Doesn't suit everyone at the table" }]).map((b) => `${esc(b.text)}.${sourceLink(b.source)}`).join(' ');
};

function mealRow(s, recipe, items, eater, blocked = false) {
  const c = costPerPerson(recipe, s.household.members, items), off = s.bundles[s.storeId]?.[recipe.id];
  const facts = blocked ? 'No longer suits everyone' : [`${recipe.minutes} min`, c === null ? 'item missing in store' : `${peso(c)} each`, off && `${peso(off)} off`].filter(Boolean).join(', ');
  return `<li><button type="button" class="open meal" data-act="open" data-args='["${recipe.id}"]'>${plate(portionFor(recipe, eater), eater.name)}<span><b>${esc(mealName(s, recipe.id))}</b><small>${blocked ? icon('triangle-alert', 16) : ''}${facts}</small></span></button>
    ${stepper(s, recipe.id) ?? iconButton('cook', [recipe.id, 1], 'plus', `Add ${recipe.name} to this week`)}</li>`;
}

function detail(s, me) {
  const recipe = recipeNow(s, s.open), people = plannedMembers(s.household.members), items = storeOf(s).items;
  const stops = blockers(recipe, s.household), cost = costPerPerson(recipe, s.household.members, items), first = people[0];
  return `<section class="band hero"><div class="told"><h1>${esc(mealName(s, recipe.id))}</h1>
        <p class="facts">${recipe.minutes} minutes${cost === null ? '. Not every item is in this store.' : `, about ${peso(cost)} per person`}</p>
        <div class="row">${stepper(s, recipe.id) ?? (stops.length ? '' : button('cook', [recipe.id, 1], 'Add to this week', 'main'))}</div></div>
      <div class="proof">${stops.length ? `<div class="miss"><h3>${icon('triangle-alert')}No longer suits everyone</h3><p>${because(stops, me)}</p></div>` : `<h2>Why this meal</h2>${reasonList(visibleTo(me.id, reasonsFor(recipe, s.household)))}`}</div>
      <div class="shown">${comparePlates(recipe, people)}</div></section>
    <section class="band split even"><div><h2>Ingredients</h2><div class="x-scroll"><table><thead><tr><th>Ready to cook</th>${people.map((m) => `<th class="num">${esc(m.name)}</th>`).join('')}</tr></thead><tbody>${Object.keys(portionFor(recipe, first)).map((f) => `<tr><td>${esc(food(f))}</td>${people.map((m) => `<td class="num">${portionFor(recipe, m)[f] ?? 0} g</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="fine">Rice and monggo are weighed cooked.</p></div>
      <div><h2>Steps</h2><ol class="steps">${recipe.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div></section>`;
}

function basket(s) {
  const planned = Object.keys(s.plan);
  if (!planned.length) return empty('Nothing to buy yet', 'Add a meal and its ingredients appear here, matched to your store.', button('tab', ['meals'], 'Choose meals', 'main'));
  const input = basketInput(s), b = buildBasket(input), store = storeOf(s), budget = s.household.budget, over = b.total - budget;
  const swaps = cheaperSwaps(input, s.household).slice(0, 3);
  const made = Object.entries(s.swaps).filter(([id]) => s.plan[id]).flatMap(([id, w]) => Object.entries(w).map(([from, to]) => [id, from, to]));
  return `<section class="band split"><div>
      <h1>${peso(Math.abs(over))} ${over > 0 ? 'over budget' : 'left'}</h1>
      <div class="meter ${over > 0 ? 'over' : ''}" role="img" aria-label="${peso(b.total)} of ${peso(budget)} used"><i style="width:${Math.min(100, budget ? (b.total / budget) * 100 : 100)}%"></i></div>
      <p>${peso(b.total)} of ${peso(budget)} shared this week, for ${plural(sum(s.plan), 'meal')}.${b.discount ? ` Bundles take off ${peso(b.discount)}.` : ''}${b.missing.length ? ` ${plural(b.missing.length, 'item')} not priced yet.` : ''}</p>
      <label for="store">Store</label>${select('store', 'store', [], s.stores.map((x) => [x.id, `${x.name}, ${x.kind.toLowerCase()}`]), s.storeId)}
      ${b.missing.map((l) => missing(s, l, store)).join('')}
      <table class="lines"><thead><tr><th>Item</th><th class="num">Buy</th><th class="num">Price</th></tr></thead><tbody>${b.lines.filter((l) => l.status !== 'missing').map((l) => `<tr class="${l.status}"><td><b>${esc(l.item?.name ?? food(l.food))}</b><small>Needs ${grams(l.grams)}</small></td><td class="num">${l.status === 'have' ? 'At home' : `${l.packs} × ${grams(l.item.pack)}`}</td><td class="num">${l.status === 'have' ? '–' : peso(l.cost)}<button type="button" class="link" data-act="have" data-args='["${l.food}"]'>${l.status === 'have' ? 'Buy it' : 'Have it'}</button></td></tr>`).join('')}</tbody></table>
    </div><aside>
      ${swaps.length ? `<h2>Spend less</h2><p>Each swap still suits everyone.</p><ul class="list">${swaps.map((w) => `<li><span><b>${esc(food(w.to))}</b><small>in ${esc(RECIPES.find((r) => r.id === w.id).name.toLowerCase())}</small></span>${button('swap', [w.id, w.from, w.to], `Save ${peso(w.saving)}`)}</li>`).join('')}</ul>` : ''}
      ${made.length ? `<h2>Swaps made</h2><ul class="list">${made.map(([id, from, to]) => `<li><span><b>${esc(food(to))}</b><small>instead of ${esc(food(from).toLowerCase())}</small></span>${button('swap', [id, to, from], 'Undo')}</li>`).join('')}</ul>` : ''}
    </aside></section>`;
}

const STARTERS = ['Does this week look balanced?', 'What could I eat more of?', 'Is there a cheaper swap that still suits me?'];
function ask(s, me) {
  const c = s.consult;
  if (!c) return `<section class="band narrow"><h1>Ask a dietitian</h1><p>For when you'd like a second opinion. Your plan works without one.</p>
      <ul class="list">${STARTERS.map((q) => `<li><button type="button" class="open" data-act="starter" data-args="${esc(JSON.stringify([q]))}">${q}</button>${icon('chevron-right')}</li>`).join('')}</ul>
      <form data-submit="ask" data-args="[]"><label for="q">Or write your own</label><textarea id="q" name="question" rows="3" maxlength="280" required></textarea><button class="btn main">Send</button></form>
      <p class="status">${icon('lock', 16)}Shares your meals, basket and your own health details, not anyone else's</p></section>`;
  if (c.by !== me.id) return empty('Someone else is asking', `${esc(s.household.members.find((m) => m.id === c.by).name)} has a private conversation open. You can ask once it's closed.`);
  const ideas = c.ideas.filter((i) => s.plan[i.id] && i.from in recipeNow(s, i.id).items);
  return `<section class="band narrow"><h1>${c.reply || ideas.length ? 'You have a reply' : 'Question sent'}</h1><p class="question">${esc(c.question)}</p>
      ${c.reply ? `<p class="note"><b>${esc(DIETITIAN)}</b>${esc(c.reply)}</p>` : ideas.length ? '' : '<p>Carry on cooking and shopping. The reply will appear here.</p>'}
      ${ideas.length ? `<h2>Ideas to try</h2><p>Nothing changes unless you want it to.</p><ul class="list">${ideas.map((i) => `<li><span><b>${esc(food(i.to))}</b><small>instead of ${esc(food(i.from).toLowerCase())} in ${esc(RECIPES.find((r) => r.id === i.id).name.toLowerCase())}</small></span><span class="row">${button('answerIdea', [i.id, i.from, true], 'Try it')}${iconButton('answerIdea', [i.id, i.from, false], 'x', 'Skip this idea')}</span></li>`).join('')}</ul>` : ''}
      <button type="button" class="link" data-act="endConsult" data-args="[]">Close and stop sharing</button></section>`;
}

function missing(s, line, store) {
  const ids = Object.keys(s.plan).filter((id) => line.food in recipeNow(s, id).items);
  const options = ids.length ? safeSubstitutes(line.food, recipeNow(s, ids[0]), s.household, store.items) : [];
  return `<div class="miss"><h3>${icon('triangle-alert')}Not available: ${esc(food(line.food).toLowerCase())}</h3>
    <p>${esc(store.name)} is out, and you need ${grams(line.grams)}. ${options.length ? 'Use something else that suits everyone, or enter one you found.' : 'Enter one you found elsewhere.'}</p>
    <div class="row">${options.map((to, i) => button('swapAll', [ids, line.food, to], `Use ${food(to).toLowerCase()}`, i ? '' : 'main')).join('')}</div>
    <form class="inline" data-submit="addItem" data-args='["${line.food}"]'><div><label for="pk-${line.food}">Pack, g</label><input id="pk-${line.food}" name="pack" type="number" min="1" required value="100"></div><div><label for="pr-${line.food}">Price, ₱</label><input id="pr-${line.food}" name="price" type="number" min="1" required></div><button class="btn">Add</button></form></div>`;
}

const ALLERGENS = [['fish', 'Fish'], ['egg', 'Egg'], ['soy', 'Soy'], ['wheat', 'Wheat']];
function home(s, me) {
  const h = s.household;
  return `<section class="band split even"><div><h1>Household</h1>
      <label for="budget">Shared food budget, ₱ a week</label><input id="budget" type="number" min="0" step="50" value="${h.budget}" data-change="budget" data-args="[]">
      <label for="mins">Longest you'll cook</label>${select('mins', 'mins', [], [20, 30, 40, 60].map((n) => [String(n), `${n} minutes`]), String(h.maxMinutes))}</div>
      <div><p class="lab">You cook with</p><div class="row">${['stove', 'rice cooker'].map((t) => toggle('tool', [t], h.tools.includes(t), t[0].toUpperCase() + t.slice(1))).join('')}</div>
      <form class="inline" data-submit="addMember" data-args="[]"><div><label for="nm">Add a person</label><input id="nm" name="name" required maxlength="24" placeholder="Name"></div><button class="btn">Add</button></form></div></section>
    <div class="people">${[...h.members].sort((a, b) => (b.id === me.id) - (a.id === me.id)).map((m) => person(s, m, m.id === me.id)).join('')}</div>`;
}

function person(s, m, mine) {
  const c = CONDITIONS[m.condition];
  return `<section class="band"><h2>${mine ? 'You' : esc(m.name)}</h2>
    <label for="goal-${m.id}">Goal</label>${select(`goal-${m.id}`, 'member', [m.id, 'goal'], Object.entries(GOAL_LABELS), m.goal)}
    <label for="act-${m.id}">Activity</label>${select(`act-${m.id}`, 'member', [m.id, 'activity'], [['usual', 'Usual day'], ['active', 'Active, larger portions']], m.activity)}
    <p class="lab">Allergies, always left out</p><div class="row">${ALLERGENS.map(([k, l]) => toggle('allergy', [m.id, k], m.allergies.includes(k), l)).join('')}</div>
    ${mine ? `<label for="cond-${m.id}">Diagnosed condition</label>${select(`cond-${m.id}`, 'member', [m.id, 'condition'], Object.entries(CONDITIONS).map(([k, v]) => [k, v.label]), m.condition)}
      <p class="status">${icon('lock', 16)}Only you and the dietitian see this</p>
      ${m.condition === 'gerd' ? `<p class="lab">Your triggers</p><div class="row">${Object.entries(TRIGGERS).map(([k, t]) => toggle('trigger', [m.id, k], m.triggers.includes(k), t.label)).join('')}</div>` : ''}
      ${m.condition !== 'none' ? `<p class="note"><b>${c.mode === 'refer' ? 'A dietitian should plan this with you' : 'The rule we follow'}</b>${esc(c.rule)}${sourceLink(c.source)}</p>${c.mode === 'refer' ? button('tab', ['ask'], 'Ask a dietitian') : ''}` : ''}`
    : `<p class="status">${icon('lock', 16)}Health details are private to them</p>`}
    ${isReferred(m) && !mine ? '<p>Not included in shared meals right now.</p>' : ''}
    ${s.household.members.length > 1 ? `<button type="button" class="link" data-act="removeMember" data-args='["${m.id}"]'>Remove ${esc(m.name)}</button>` : ''}</section>`;
}
