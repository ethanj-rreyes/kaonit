// Meals: rows to browse, a filtered grid, and one meal.
import { FOODS, RICE, SALE } from '../data/foods.js';
import { ITEM, STAPLES } from '../data/items.js';
import { CUISINES, FNRI, NIH } from '../data/recipes.js';
import { CONDITIONS } from '../data/rules.js';
import { clashes, shelf } from '../domain/catalog.js';
import { CHIPS, GOALS, MEAL_SORTS, blocks, forYou, isReferred, isTeen, notes, searchMeals } from '../domain/fit.js';
import { SIDE_VEG, costOf, foodsIn, mains, percents, riceOf, serving, servingCost, shares, shopping, vegGap } from '../domain/meals.js';
import { adjustOf, dish, dishes, me, servingsOf, storeOf, table } from '../state/store.js';
import { I, icon } from './icons.js';
import { cap, count, esc, link, list, num, select, source, whole } from './html.js';
import { needsDoctor } from '../domain/care.js';
import { doctorNote } from './plan.js';
import { plate } from './plate.js';

const adj = (s) => (d) => adjustOf(s, d.id);
const cheap = (id) => ITEM[id].name;

export function mealCard(s, d) {
  const p = me(s), a = adjustOf(s, d.id), no = blocks(d, p), c = servingCost(d, shelf(storeOf(s)), a), off = storeOf(s)?.deals[d.id];
  return `<button class="card" data-do="meal" data-id="${d.id}"><span class="tile">${plate(shares(d, a))}${off ? `<em>₱${off} off</em>` : ''}</span>
<b>${esc(d.name)}</b><small>${no.length ? `<strong class="no">${no[0]}</strong>` : `${d.time ? `${d.time} min, ` : ''}${percents(shares(d, a))[0]}% vegetables`}</small><small class="cost">${c.sum ? `${c.exact ? '' : 'from '}${whole(c.sum)} a serving` : 'No price yet'}</small></button>`;
}
const lane = (s, title, dishesIn, more) => (dishesIn.length ? `<section class="lane"><div class="lh"><h2>${title}</h2>${more ? `<button class="link" data-do="lane" data-more='${JSON.stringify(more)}'>See all</button>` : ''}</div><div class="track">${dishesIn.slice(0, 8).map((d) => mealCard(s, d)).join('')}</div></section>` : '');

export function mealResults(s) {
  const p = me(s), f = s.meal, all = searchMeals(dishes(s), f, adj(s), cheap);
  const ok = all.filter((d) => !blocks(d, p).length), hidden = all.length - ok.length, shown = f.showAll ? all : ok;
  const more = hidden ? `<p class="hid">${count(hidden, 'meal')} ${hidden === 1 ? 'doesn’t' : 'don’t'} suit you. <button class="link" data-do="showall">${f.showAll ? 'Hide' : 'Show'}</button></p>` : '';
  if (!shown.length) return `<div class="pad"><h2>No meals match</h2><p class="mut">Try fewer filters, or add your own.</p><button class="link" data-do="clearmeals">Clear filters</button>${more}</div>`;
  return `<section class="pad res"><h2 aria-live="polite">${count(shown.length, 'meal')}</h2><div class="grid">${shown.map((d) => mealCard(s, d)).join('')}</div>${more}</section>`;
}
const filtering = (f) => f.all || f.q || f.cuisine !== 'All' || f.main || f.sort || f.chips.length;

function rows(s) {
  const p = me(s), a = adj(s), ok = dishes(s).filter((d) => !blocks(d, p).length), mine = forYou(dishes(s), p, a);
  const title = p.condition === 'diabetes' ? 'Closest to your plate' : p.condition === 'bp' || p.goal === 'salt' ? 'Lower in salt' : p.goal === 'protein' ? 'High in protein' : p.goal === 'fiber' ? 'High in fiber' : 'Full of vegetables';
  const planned = Object.keys(table(s).meals).map((id) => dish(s, id)).filter((d) => d && (!d.own || d.by === s.me));
  return `${isReferred(p) ? `<p class="note in">${CONDITIONS[p.condition].say}${CONDITIONS[p.condition].source ? ` ${source(CONDITIONS[p.condition].source)}` : ''} You can still browse, but we won’t pick meals for you.</p>` : '<button class="planme" data-do="plan"><span><b>Plan my week</b><small>Meals that fit your health, time and budget</small></span>' + icon(I.right, 26) + '</button>'}
${lane(s, 'Cooking this week', planned)}${lane(s, title, mine)}
${lane(s, '40 minutes or less', ok.filter((d) => d.time && d.time <= Math.min(40, p.time)), { chips: ['quick'] })}
${lane(s, 'Filipino favorites', ok.filter((d) => d.c === 'Filipino'), { cuisine: 'Filipino' })}
${lane(s, 'Around the world', ok.filter((d) => d.c !== 'Filipino'), { all: true })}
${lane(s, 'Beans and tofu', ok.filter((d) => mains(d).includes('Beans and tofu')), { main: 'Beans and tofu' })}
<div class="pad"><button class="btn alt" data-do="lane" data-more='{"all":true}'>See all ${ok.length} meals</button></div>`;
}

export function mealsView(s) {
  const f = s.meal, D = dishes(s), kinds = ['Chicken', 'Fish', 'Pork', 'Beans and tofu', 'Pasta', 'Eggs'].filter((k) => D.some((d) => mains(d).includes(k)));
  const cuisines = ['All', ...CUISINES.filter((c) => D.some((d) => d.c === c)), ...(D.some((d) => d.own) ? ['Yours'] : [])];
  return `<div class="top stick"><div class="hd"><h1>What are you cooking, ${esc(me(s).name)}?</h1><button class="pill" data-do="newrecipe">Add recipe</button></div>
<input type="search" id="mq" data-find="meal" aria-label="Search meals or ingredients" placeholder="Search meals or ingredients" value="${esc(f.q)}">
<div class="tabs2" role="group" aria-label="Cuisine">${cuisines.map((c) => `<button data-do="cuisine" data-v="${c}" aria-pressed="${f.cuisine === c}">${c}</button>`).join('')}</div></div>
<div class="two">${select('f-main', 'meal.main', [['', 'Anything'], ...kinds.map((k) => [k, k])], f.main, 'Main ingredient')}${select('f-sort', 'meal.sort', Object.entries(MEAL_SORTS).map(([k, v]) => [k, v.label]), f.sort, 'Sort')}</div>
<div class="chips">${Object.entries(CHIPS).map(([k, c]) => `<button data-do="chip" data-v="${k}" aria-pressed="${f.chips.includes(k)}">${c.label}</button>`).join('')}</div>
<div id="results">${filtering(f) ? mealResults(s) : rows(s)}</div>`;
}

export function mealView(s) {
  const d = dish(s, s.open), p = me(s), a = adjustOf(s, d.id), n = servingsOf(s, d.id), items = shelf(storeOf(s)), t = table(s);
  const sh = shares(d, a), pc = percents(sh), no = blocks(d, p), why = no.length ? [] : notes(d, p, a), lines = shopping(d, n, items, a), cost = costOf(lines);
  const bare = lines.filter((l) => !l.item.price), out = lines.filter((l) => l.item.out && l.item.price), added = t.meals[d.id] === n && lines.every((l) => (t.basket[l.id]?.qty ?? 0) >= l.packs);
  const gap = vegGap(d, a), veg = SIDE_VEG.filter((v) => !clashes(v, p).length), pick = a.veg?.id ?? s.vegPick ?? (['Filipino', 'East Asian', 'Thai'].includes(d.c) ? 'pechay' : 'repolyo');
  const have = foodsIn(d).filter((f) => STAPLES.includes(f)).map((f) => ITEM[f].name.replace(/^Datu Puti |, well-milled/g, '').toLowerCase());
  return `<div class="top det">${`<button type="button" class="bk" data-do="back">${icon(I.left, 20)}${s.via === 'plan' ? 'Your plan' : 'All meals'}</button>`}<div class="dish"><div id="plate">${plate(sh)}</div></div></div>
<div class="pad info"><h1>${esc(d.name)}</h1><p class="mut">${[d.c, ...mains(d)].filter(Boolean).join(', ')}. ${d.own ? 'Your recipe' : link(d.src === 'NIH' ? NIH : FNRI, `${d.src} recipe, page ${d.p}`)}</p>
<div class="key">${[['veg', 'Vegetables'], ['pro', 'Protein'], ['car', 'Rice and carbs']].map(([c, l], i) => `<div><b>${pc[i]}%</b><small><i class="${c}"></i>${l}</small></div>`).join('')}</div>
${no.length ? `<div class="note"><b>This doesn’t suit you</b>${no.map((x) => `<br>${x}`).join('')}</div>` : ''}
${why.length ? `<ul class="why">${why.map((x) => `<li class="${x.tone}">${icon(x.tone === 'good' ? I.check : I.right, 18)}<span>${x.text}${x.source ? `. ${source(x.source)}` : ''}</span></li>`).join('')}</ul>` : ''}
${needsDoctor(p) && d.r ? doctorNote : ''}
${gap && !isReferred(p) && !no.length ? `<div class="fix">${a.veg ? `<p><b>${a.veg.g} g of ${ITEM[a.veg.id].name.toLowerCase()} added</b> to each serving</p><button class="link" data-do="noveg">Remove</button>`
    : `<p><b>Fill half the plate</b> with a side of vegetables</p>${select('f-veg', 'vegPick', veg.map((v) => [v, ITEM[v].name]), pick, 'Vegetable')}<button class="btn sm" data-do="addveg" data-id="${pick}" data-g="${gap}">Add ${gap} g</button>`}</div>` : ''}
<div class="opts"><div class="serv"><span>Servings</span><button data-do="serve" data-n="${n - 1}" aria-label="Fewer servings">−</button><b aria-live="polite">${n}</b><button data-do="serve" data-n="${n + 1}" aria-label="More servings">+</button></div>
${d.r ? `<div class="seg" role="group" aria-label="Cups of rice"><span>Rice</span>${[[0, 'None'], [0.5, '½ cup'], [1, '1 cup']].filter(([v]) => v === 1 || !needsDoctor(p)).map(([v, l]) => `<button data-do="rice" data-v="${v}" aria-pressed="${a.rice === v}">${l}</button>`).join('')}</div>` : ''}</div>
<button class="btn" ${added ? 'data-do="tab" data-tab="basket"' : 'data-do="addmeal"'}>${added ? 'See your basket' : `Add ingredients, ${whole(cost)}`}</button>
${bare.length ? `<p class="fine">Not counting ${list(bare.map((l) => l.item.name.toLowerCase()))}, which ${bare.length > 1 ? 'have' : 'has'} no verified price yet.</p>` : ''}${out.length ? `<p class="fine">Sold out at ${esc(storeOf(s).name)}: ${list(out.map((l) => l.item.name.toLowerCase()))}.</p>` : ''}
<div class="links"><button class="link" data-do="sheet" data-sheet="cook">Nutrition and steps</button><button class="link" data-do="ate">I ate this</button>${d.own ? '<button class="link" data-do="editrecipe">Edit recipe</button>' : ''}</div>
<h2>Ingredients</h2><ul class="lst">${lines.map((l) => `<li><button class="info" data-do="item" data-id="${l.id}">${l.item.name}</button><span class="mut">${l.packs > 1 ? `${l.packs} × ` : ''}${l.item.size}</span></li>`).join('')}
${have.length ? `<li class="mut">Usually at home: ${have.join(', ')}</li>` : ''}${d.also ? `<li class="mut">Also needed: ${d.also}</li>` : ''}</ul></div>`;
}

export function cookSheet(s) {
  const d = dish(s, s.open), p = me(s), a = adjustOf(s, d.id), n = serving(d, a), rice = riceOf(d, a), F = d.src === 'DOST-FNRI';
  const row = ([l, v, u, dec = 1]) => (v == null ? '' : `<div><dt>${l}</dt><dd><b>${num(v, dec)}</b> ${u}</dd></div>`);
  const extra = !d.own && !rice && !a.veg ? d.e.filter(([l]) => !['Fiber', 'Sodium'].includes(l)) : [];
  const with_ = [rice && `${rice === 1 ? '1' : '½'} cup of rice`, a.veg && `${a.veg.g} g of ${ITEM[a.veg.id].name.toLowerCase()}`].filter(Boolean);
  return [d.name, `<h3>One serving${with_.length ? ` with ${list(with_)}` : ''}</h3>${d.size ? `<p class="fine">${d.size}</p>` : ''}
<dl class="nut">${[...(isTeen(p) ? [] : [['Energy', n.kcal, 'kcal', 0]]), ['Protein', n.protein, 'g'], ['Carbs', n.carbs, 'g'], ['Fat', n.fat, 'g'], ['Fiber', n.fiber, 'g'], ['Sodium', n.sodium, 'mg', 0], ...extra].map(row).join('')}</dl>
${n.sodium == null ? '<p class="fine">This recipe doesn’t list its sodium.</p>' : ''}
${d.steps ? `<h3>How to cook it</h3>${d.prep ? `<p>${d.prep}.</p>` : ''}<ol class="stp">${d.steps.map((x) => `<li>${x}</li>`).join('')}</ol>` : ''}
<h3>Where this comes from</h3><div class="srcs">${d.own ? `<p>Added up from ${source('philfct')} and your amounts. A few foods they don’t list use ${source('usda')}.</p>` : `<p>Recipe and nutrition: ${link(F ? FNRI : NIH, F ? 'DOST-FNRI healthy recipes booklet' : 'Deliciously Healthy Dinners, U.S. National Institutes of Health')}, page ${d.p}. It serves ${d.sv}, and we scale it to your servings. The steps are shortened.${F ? '' : ' Cups and pieces are turned into grams with USDA weights.'}</p>`}
${with_.length ? `<p>${cap(list([rice && 'rice', a.veg && 'the added vegetable'].filter(Boolean)))}: ${source(!a.veg || /^[A-Z]/.test(SALE[a.veg.id]) ? 'philfct' : 'usda')}.</p>` : ''}<p>The plate shows each food’s share by weight, which is close to the space it takes up.</p></div>`];
}

const PARTS = [['veg', 'Vegetables'], ['protein', 'Meat, fish, eggs and beans'], ['carb', 'Rice, bread and other carbs'], ['flavor', 'Seasonings and oil']];
export function recipeRows(r) {
  return Object.entries(r.g).map(([k, g]) => `<div class="ig"><span>${FOODS[k].l}</span><input type="number" inputmode="numeric" min="1" max="1000" id="g-${k}" data-gram="${k}" value="${g}" aria-label="Grams of ${FOODS[k].l}"><span>g</span><button type="button" data-do="dropfood" data-id="${k}" aria-label="Remove ${FOODS[k].l}">×</button></div>`).join('');
}
export function recipeLive(r) {
  const s = shares({ own: 1, g: Object.fromEntries(Object.entries(r.g).filter(([, g]) => g > 0)) }), pc = percents(s), any = s.some((x) => x > 0);
  return `${plate(any ? s : [0, 0, 0])}<p aria-live="polite">${any ? `${pc[0]}% vegetables, ${pc[1]}% protein, ${pc[2]}% carbs` : 'Add ingredients to fill the plate'}</p>`;
}
export const recipeSheet = (r) => [r.id ? 'Edit your recipe' : 'Add your own recipe', `<form id="recipe" novalidate><div class="live" id="live">${recipeLive(r)}</div>
<label class="fld" for="rn">Name</label><input id="rn" maxlength="60" value="${esc(r.name)}" aria-describedby="e-rn"><p class="err" id="e-rn" aria-live="polite"></p>
<div class="two flat"><div><label class="fld" for="rt">Minutes to cook</label><input id="rt" type="number" inputmode="numeric" min="1" max="600" value="${r.time ?? ''}" aria-describedby="e-rt"><p class="err" id="e-rt" aria-live="polite"></p></div>${select('rc', '', CUISINES.map((c) => [c, c]), r.c, 'Cuisine')}</div>
<h3>Ingredients for one serving</h3><div id="foods">${recipeRows(r)}</div><label class="fld" for="ra">Add an ingredient<select id="ra"><option value="">Choose one</option>${PARTS.map(([p, l]) => `<optgroup label="${l}">${Object.entries(FOODS).filter(([, f]) => f.p === p && f.n).sort((x, y) => x[1].l.localeCompare(y[1].l)).map(([k, f]) => `<option value="${k}">${f.l}</option>`).join('')}</optgroup>`).join('')}</select></label><p class="err" id="e-ra" aria-live="polite"></p>
<button class="btn">Save recipe</button>${r.id ? '<button type="button" class="link mid" data-do="delrecipe">Delete recipe</button>' : ''}</form>`];
export { GOALS, RICE };
