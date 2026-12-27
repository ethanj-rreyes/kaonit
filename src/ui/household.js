import { RECIPES } from '../data/recipes.js';
import { CONDITIONS, TRIGGERS } from '../data/rules.js';
import { applySwaps, portionFor } from '../domain/portions.js';
import { nutritionOf } from '../domain/nutrition.js';
import { GOAL_LABELS, isReferred, plannedMembers, recommend, visibleTo } from '../domain/recommend.js';
import { buildBasket, cheaperSwaps, costPerPerson, safeSubstitutes } from '../domain/basket.js';
import { button, chip, esc, food, grams, peso, reasonList, select, sourceLink } from './dom.js';
import { plate } from './plate.js';

export const storeOf = (s) => s.stores.find((x) => x.id === s.storeId);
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
  const tabs = [['meals', 'Meals'], ['basket', 'Basket'], ['home', 'Household']];
  return `<div class="sub"><nav class="tabs" aria-label="Household">${tabs.map(([k, l]) => `<button type="button" data-act="tab" data-args='["${k}"]' aria-current="${s.tab === k ? 'page' : 'false'}">${l}</button>`).join('')}</nav>
    <div class="viewer"><span>Viewing as</span>${s.household.members.map((m) => chip('viewer', [m.id], m.id === s.viewer, m.name)).join('')}</div></div>
    ${{ meals, basket, home }[s.tab](s, me)}`;
}

function badge(s, id) {
  // Shown for every household: showing it only when someone has a condition would give that away.
  return s.reviews[id]
    ? '<span class="tag ok">Dietitian reviewed (simulated)</span>'
    : '<span class="tag wait">Not yet checked by a dietitian</span>';
}
const stepper = (s, id) => {
  const n = s.plan[id] ?? 0;
  return n
    ? `<span class="step"><button type="button" aria-label="Cook one less time" data-act="cook" data-args='["${id}",${n - 1}]'>−</button><b>${n}× this week</b><button type="button" aria-label="Cook one more time" data-act="cook" data-args='["${id}",${n + 1}]'>+</button></span>`
    : button('cook', [id, 1], 'Add to the week', 'main');
};

function meals(s, me) {
  const { shown, hidden } = recommend(RECIPES, s.household, s.swaps);
  const people = plannedMembers(s.household.members);
  if (!people.length) return `<section class="band"><h1>A dietitian plans this first</h1><p>Nobody at this table can be planned for by the app yet. Open Household to see why.</p></section>`;
  if (!shown.length) return `<section class="band"><h1>No meal fits everyone yet</h1><p>Try a longer cooking time or another tool in Household. Allergies and health rules are never relaxed.</p></section>${leftOut(hidden, me)}`;
  const focus = shown.find((x) => x.recipe.id === s.focus) ?? shown[0];
  const { recipe, reasons } = focus;
  const items = storeOf(s).items;
  const cost = costPerPerson(recipe, s.household.members, items);
  const note = s.reviews[recipe.id]?.note;
  return `<section class="leaf"><div class="wrap hero">
      <div class="plates">${people.map((m) => { const p = portionFor(recipe, m), n = nutritionOf(p); return `<figure>${plate(p, `${esc(m.name)}'s plate`)}<figcaption><b>${esc(m.name)}</b> ${Math.round(n.kcal)} kcal, ${Math.round(n.protein)} g protein, ${Math.round(n.carbs)} g carbs</figcaption></figure>`; }).join('')}</div>
      <div class="told"><h1>${esc(mealName(s, recipe.id))}</h1>
        <p class="facts">${recipe.minutes} minutes · ${cost === null ? 'some items not in this store' : `about ${peso(cost)} per person`}</p>
        <h2>Why this meal?</h2>${reasonList(visibleTo(me.id, reasons))}
        ${note ? `<blockquote><b>Dietitian's note (simulated)</b> ${esc(note)}</blockquote>` : ''}
        <div class="row">${stepper(s, recipe.id)}${badge(s, recipe.id)}</div>
        <details><summary>Ingredients and steps</summary><div class="cook"><table><thead><tr><th>Cooked or edible weight</th>${people.map((m) => `<th>${esc(m.name)}</th>`).join('')}</tr></thead><tbody>${Object.keys(portionFor(recipe, people[0])).map((f) => `<tr><td>${esc(food(f))}</td>${people.map((m) => `<td>${portionFor(recipe, m)[f] ?? 0} g</td>`).join('')}</tr>`).join('')}</tbody></table><ol>${recipe.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div></details>
      </div></div></section>
    <section class="band"><h2>Meals that suit your table</h2><div class="cards">${shown.map((x) => card(s, x, items)).join('')}</div></section>
    ${leftOut(hidden, me)}`;
}

function card(s, { recipe }, items) {
  const c = costPerPerson(recipe, s.household.members, items), off = s.bundles[s.storeId]?.[recipe.id];
  return `<article class="card" ${recipe.id === s.focus ? 'data-on' : ''}><button type="button" class="open" data-act="focus" data-args='["${recipe.id}"]'><b>${esc(mealName(s, recipe.id))}</b><span>${recipe.minutes} min · ${c === null ? 'item missing in store' : `${peso(c)} each`}</span></button>
    ${off ? `<span class="tag deal">Store bundle: ${peso(off)} off</span>` : ''}${stepper(s, recipe.id)}</article>`;
}

function leftOut(hidden, me) {
  if (!hidden.length) return '';
  return `<section class="band soft"><h2>Left out, and why</h2><ul class="left">${hidden.map(({ recipe, blockers }) => {
    const seen = visibleTo(me.id, blockers).filter((b) => !b.neutral);
    const list = seen.length ? seen : [{ text: "Doesn't suit everyone at the table" }];
    return `<li><b>${esc(recipe.name)}</b><span>${list.map((b) => esc(b.text) + sourceLink(b.source)).join('. ')}</span></li>`;
  }).join('')}</ul></section>`;
}

function basket(s, me) {
  const input = basketInput(s), b = buildBasket(input), store = storeOf(s), budget = s.household.budget;
  const over = b.total - budget, planned = Object.keys(s.plan);
  if (!planned.length) return '<section class="band"><h1>Your basket is empty</h1><p>Add a meal and its ingredients appear here, matched to your store.</p></section>';
  const waiting = planned.filter((id) => !s.reviews[id]).length;
  const swaps = cheaperSwaps(input, s.household).slice(0, 3);
  return `<section class="band"><div class="split"><div>
      <h1>${over > 0 ? `${peso(over)} over budget` : `${peso(-over)} left this week`}</h1>
      <div class="meter" role="img" aria-label="${peso(b.total)} of ${peso(budget)} used"><i class="${over > 0 ? 'over' : ''}" style="width:${Math.min(100, budget ? (b.total / budget) * 100 : 100)}%"></i></div>
      <p>${peso(b.total)} of the ${peso(budget)} you share, for ${planned.reduce((n, id) => n + s.plan[id], 0)} cooked meals.${b.discount ? ` Store bundles saved ${peso(b.discount)}.` : ''}</p>
      <label for="store">Store</label>${select('store', 'store', [], s.stores.map((x) => [x.id, `${x.name}, ${x.kind.toLowerCase()}`]), s.storeId)}
      ${b.missing.map((l) => missing(s, l, store)).join('')}
      <table class="lines"><thead><tr><th>Item</th><th>Buy</th><th>Price</th></tr></thead><tbody>${b.lines.filter((l) => l.status !== 'missing').map((l) => `<tr class="${l.status}"><td><b>${esc(l.item?.name ?? food(l.food))}</b><small>${grams(l.grams)} needed</small></td><td>${l.status === 'have' ? 'At home' : `${l.packs} × ${grams(l.item.pack)}`}</td><td>${l.status === 'have' ? '' : peso(l.cost)}<button type="button" class="link" data-act="have" data-args='["${l.food}"]'>${l.status === 'have' ? 'Buy it' : 'I have it'}</button></td></tr>`).join('')}</tbody></table>
    </div><aside>
      ${swaps.length ? `<h2>Spend less, still suits everyone</h2><ul class="plain">${swaps.map((w) => `<li><span>In ${esc(RECIPES.find((r) => r.id === w.id).name.toLowerCase())}, use ${esc(food(w.to).toLowerCase())}</span>${button('swap', [w.id, w.from, w.to], `Save ${peso(w.saving)}`)}</li>`).join('')}</ul>` : ''}
      <h2>Dietitian check</h2>
      <p>${s.shared ? (waiting ? `${waiting} of ${planned.length} meals are waiting for review.` : 'Every meal in this basket has been reviewed.') : 'Your basket is not shared.'} Sharing shows the dietitian your meals, basket and each person's needs.</p>
      <label class="check"><input type="checkbox" id="share" data-change="share" data-args="[]" ${s.shared ? 'checked' : ''}> Share this basket with a dietitian</label>
      ${planned.filter((id) => s.reviews[id]).map((id) => `<blockquote><b>${esc(mealName(s, id))}</b> ${esc(s.reviews[id].note || 'Approved.')}</blockquote>`).join('')}
      ${Object.entries(s.swaps).filter(([id, w]) => s.plan[id] && Object.keys(w).length).length ? `<h2>Swaps you made</h2><ul class="plain">${Object.entries(s.swaps).filter(([id]) => s.plan[id]).flatMap(([id, w]) => Object.entries(w).map(([from, to]) => `<li><span>${esc(food(from))} to ${esc(food(to).toLowerCase())}</span>${button('swap', [id, to, from], 'Undo')}</li>`)).join('')}</ul>` : ''}
    </aside></div></section>`;
}

function missing(s, line, store) {
  const ids = Object.keys(s.plan).filter((id) => line.food in recipeNow(s, id).items);
  const options = ids.length ? safeSubstitutes(line.food, recipeNow(s, ids[0]), s.household, store.items) : [];
  return `<div class="miss"><b>Not available at ${esc(store.name)}: ${esc(food(line.food).toLowerCase())}</b>
    <p>You need ${grams(line.grams)}. ${options.length ? 'Swap it for something that still suits everyone, or add it by hand.' : 'Add it by hand if you find it.'}</p>
    <div class="row">${options.map((to) => button('swapAll', [ids, line.food, to], `Use ${food(to).toLowerCase()}`, 'main')).join('')}</div>
    <form data-submit="addItem" data-args='["${line.food}"]'><label for="pk-${line.food}">Pack, grams</label><input id="pk-${line.food}" name="pack" type="number" min="1" required value="100"><label for="pr-${line.food}">Price, pesos</label><input id="pr-${line.food}" name="price" type="number" min="1" required placeholder="20"><button class="btn">Add item</button></form></div>`;
}

const ALLERGENS = [['fish', 'Fish'], ['egg', 'Egg'], ['soy', 'Soy'], ['wheat', 'Wheat']];
function home(s, me) {
  const h = s.household;
  return `<section class="band"><h1>Who's eating, and what fits your life</h1><div class="split even"><div>
      <label for="budget">Shared food budget, pesos a week</label><input id="budget" type="number" min="0" step="50" value="${h.budget}" data-change="budget" data-args="[]">
      <label for="mins">Longest you'll cook</label>${select('mins', 'mins', [], [20, 30, 40, 60].map((n) => [String(n), `${n} minutes`]), String(h.maxMinutes))}</div>
      <div><p class="lab">What you cook with</p><div class="row">${['stove', 'rice cooker'].map((t) => chip('tool', [t], h.tools.includes(t), t[0].toUpperCase() + t.slice(1))).join('')}</div>
      <form data-submit="addMember" data-args="[]"><label for="nm">Add someone who shares the budget</label><div class="row"><input id="nm" name="name" required maxlength="24" placeholder="Name"><button class="btn">Add</button></div></form></div></div></section>
    <section class="band soft"><h2>People</h2><div class="people">${h.members.map((m) => person(s, m, m.id === me.id)).join('')}</div></section>`;
}

function person(s, m, mine) {
  const c = CONDITIONS[m.condition];
  return `<article class="person"><h3>${esc(m.name)}${mine ? ' (you)' : ''}</h3>
    <label for="act-${m.id}">Activity</label>${select(`act-${m.id}`, 'member', [m.id, 'activity'], [['usual', 'Usual day'], ['active', 'Active, larger portions']], m.activity)}
    <label for="goal-${m.id}">Goal</label>${select(`goal-${m.id}`, 'member', [m.id, 'goal'], Object.entries(GOAL_LABELS), m.goal)}
    <p class="lab">Allergies, always left out</p><div class="row">${ALLERGENS.map(([k, l]) => chip('allergy', [m.id, k], m.allergies.includes(k), l)).join('')}</div>
    ${mine ? `<label for="cond-${m.id}">Diagnosed condition, only you and the dietitian see this</label>${select(`cond-${m.id}`, 'member', [m.id, 'condition'], Object.entries(CONDITIONS).map(([k, v]) => [k, v.label]), m.condition)}
      ${m.condition === 'gerd' ? `<p class="lab">Your triggers</p><div class="row">${Object.entries(TRIGGERS).map(([k, t]) => chip('trigger', [m.id, k], m.triggers.includes(k), t.label)).join('')}</div>` : ''}
      ${m.condition !== 'none' ? `<div class="rule ${c.mode}"><b>${c.mode === 'refer' ? 'A dietitian plans this first' : 'The rule we follow'}</b> ${esc(c.rule)}${sourceLink(c.source)}</div>` : ''}`
    : '<p class="private">Health details are private to them.</p>'}
    ${isReferred(m) && !mine ? '<p class="private">Not included in shared meals right now.</p>' : ''}
    ${s.household.members.length > 1 ? button('removeMember', [m.id], `Remove ${m.name}`, 'quiet') : ''}</article>`;
}
