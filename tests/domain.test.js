import test from 'node:test';
import assert from 'node:assert/strict';
import { FOODS, RECORDS, SALE } from '../src/data/foods.js';
import { ITEMS, ITEM, STAPLES } from '../src/data/items.js';
import { LABEL } from '../src/data/labels.js';
import { RECIPES, CUISINES } from '../src/data/recipes.js';
import { CONDITIONS, SOURCES, TRIGGERS } from '../src/data/rules.js';
import { PEOPLE, GROCER } from '../src/data/people.js';
import { isBestPrice, nutrition, packGrams, per100, searchItems, shelf } from '../src/domain/catalog.js';
import { costOf, foodsIn, percents, serving, servingCost, shares, shopping, vegGap } from '../src/domain/meals.js';
import { blocks, forYou, notes, searchMeals } from '../src/domain/fit.js';
import { cells, parsePrices } from '../src/domain/csv.js';
import { bill, demand } from '../src/domain/basket.js';

const R = Object.fromEntries(RECIPES.map((r) => [r.id, r]));
const [trisha, marco, paolo] = PEOPLE;
const plain = { rice: 1, veg: null };
const adjust = () => plain;

test('every recipe is complete and uses items the shop carries', () => {
  for (const r of RECIPES) {
    assert.ok(r.p && r.steps.length > 1 && r.n.length >= 4 && r.sv && CUISINES.includes(r.c) && r.m.length, r.id);
    for (const f of foodsIn(r)) { assert.ok(ITEM[f], `${r.id}: ${f}`); assert.ok(FOODS[f], `${r.id}: ${f} has no plate part`); assert.ok(r.g[f][1] >= r.g[f][0] * 0.4, `${r.id}: ${f}`); }
  }
});
test('printed calories agree with protein, carbs and fat', () => {
  for (const r of RECIPES) { const [k, p, c, f] = r.n; assert.ok(Math.abs(k - (p * 4 + c * 4 + f * 9)) / k < 0.16, `${r.id}: ${k} vs ${p * 4 + c * 4 + f * 9}`); }
});
test('item ids are unique and prices are positive or missing', () => {
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length);
  for (const i of ITEMS) assert.ok(i.price >= 0 && (i.price > 0) === (i.per > 0), i.id);
});
test('every nutrition record and label resolves, with a source', () => {
  for (const u of Object.values(SALE)) assert.equal(RECORDS[u].n.length, 7);
  for (const [id, l] of Object.entries(LABEL)) { assert.ok(ITEM[id], id); assert.match(l.s[1], /^https:/); assert.equal(l.n.length, 7); }
});
test('every condition that plans meals names a source', () => {
  for (const [id, c] of Object.entries(CONDITIONS)) if (c.mode === 'plan') assert.ok(SOURCES[c.source]?.url, id);
  for (const id of ['vinegar', 'tamarind', 'gata']) assert.ok(!TRIGGERS[id].named, `${id} is not on the NNC's list`);
});

test('pack sizes and unit prices', () => {
  assert.equal(Math.round(packGrams(ITEM.pechay)), 250);
  assert.equal(Math.round(packGrams(ITEM.egg)), 300);
  assert.equal(packGrams(ITEM.malunggay), 0);
  assert.equal(per100(ITEM.s2).toFixed(2), '11.61');
  assert.ok(isBestPrice(ITEMS, ITEM.s2) && !isBestPrice(ITEMS, ITEM.s1));
});
test('labels are scaled to 100 g and gaps stay gaps', () => {
  assert.equal(Math.round(nutrition('m1')[0]), 464);
  assert.equal(nutrition('c4')[6], null);
  assert.equal(nutrition('sampalok')[3], null);
});
test('sorting puts items without the figure last', () => {
  const low = searchItems(ITEMS, { sort: 'low' });
  assert.ok(low[0].price <= low[1].price); assert.equal(low.at(-1).price, 0);
  assert.ok(searchItems(ITEMS, { max: '25' }).every((i) => i.price > 0 && i.price < 25));
  assert.equal(searchItems(ITEMS, { sort: 'sodium' }).findIndex((i) => nutrition(i.id)?.[6] == null) > 50, true);
});

test('plate percentages always add up to 100', () => {
  for (const r of RECIPES) for (const rice of [0, 0.5, 1]) assert.equal(percents(shares(r, { rice, veg: null })).reduce((a, b) => a + b), 100, r.id);
});
test('a suggested vegetable brings tinola to half vegetables', () => {
  const g = vegGap(R.tinola, plain);
  assert.equal(g, 160);
  assert.ok(shares(R.tinola, { rice: 1, veg: { id: 'pechay', g } })[0] >= 0.5);
  assert.equal(vegGap(R.ratatouille, plain), 0);
});
test('rice only counts where it is served on the side', () => {
  assert.equal(serving(R.tinola, { rice: 0, veg: null }).kcal, 253);
  assert.equal(Math.round(serving(R.tinola, plain).kcal), 457);
  assert.equal(serving(R.caprese, plain).kcal, 342);
  assert.equal(serving(R.tinola, plain).sodium, null);
});
test('shopping rounds up to whole packs and skips staples', () => {
  const two = shopping(R.tinola, 2, ITEMS), ten = shopping(R.tinola, 10, ITEMS);
  assert.ok(two.every((l) => !STAPLES.includes(l.id)));
  assert.equal(two.find((l) => l.id === 'breast').packs, 1);
  assert.equal(ten.find((l) => l.id === 'breast').packs, 3);
  assert.ok(costOf(ten) > costOf(two));
  assert.equal(servingCost(R.tinola, ITEMS).exact, false);
});

test('allergies and avoided foods block a meal', () => {
  assert.deepEqual(blocks(R.adobo, paolo), ['Contains egg']);
  assert.match(blocks(R.fbangus, { ...trisha, allergies: ['milk'] })[0], /milk/);
  assert.match(blocks(R.monggo, { ...trisha, avoid: ['pork'] })[0], /pork/);
  assert.equal(blocks(R.tinola, { ...trisha, avoid: ['fish'] }).length, 1, 'patis counts as fish');
  assert.ok(forYou(RECIPES, paolo, adjust).every((d) => !blocks(d, paolo).length));
});
test('diabetes compares the plate with Pinggang Pinoy and offers a fix', () => {
  const before = notes(R.tinola, marco, plain);
  assert.ok(before.some((n) => n.tone === 'watch' && n.source === 'plate' && n.fix));
  const a = { rice: 0.5, veg: null }, after = notes(R.tinola, marco, { ...a, veg: { id: 'pechay', g: vegGap(R.tinola, a) } });
  assert.ok(after.every((n) => n.tone === 'good'), JSON.stringify(after));
});
test('missing salt is said, never guessed', () => {
  assert.match(notes(R.tinola, { ...trisha, condition: 'bp' }, plain)[0].text, /doesn’t list its salt/);
  assert.match(notes(R.thai, { ...trisha, condition: 'bp' }, plain)[0].text, /1,500/);
});
test('reflux only blocks triggers the person picked', () => {
  const p = { ...trisha, condition: 'gerd', triggers: ['tomato'] };
  assert.equal(blocks(R.sinigang, p).length, 1); assert.equal(blocks(R.tinola, p).length, 0);
});
test('referred conditions get no plan', () => {
  const p = { ...trisha, condition: 'ibs' };
  assert.deepEqual(forYou(RECIPES, p, adjust), []); assert.deepEqual(notes(R.tinola, p, plain), []);
});
test('meal filters combine', () => {
  assert.deepEqual(searchMeals(RECIPES, { cuisine: 'Mexican', main: 'Chicken' }, adjust).map((d) => d.id), ['quesadilla']);
  assert.ok(searchMeals(RECIPES, { chips: ['quick'] }, adjust).every((d) => d.time <= 40));
  assert.ok(searchMeals(RECIPES, { q: 'kamatis' }, adjust).some((d) => d.id === 'sinigang'));
});

test('the sample store changes prices without touching the official list', () => {
  const items = shelf(GROCER);
  assert.equal(items.find((i) => i.id === 'malunggay').price, 18); assert.equal(ITEM.malunggay.price, 0);
  assert.equal(items.find((i) => i.id === 'broccoli').out, true);
});
test('price lists: quotes, updates, new products and errors', () => {
  assert.deepEqual(cells('"Rice, well-milled",1 kg,52,,'), ['Rice, well-milled', '1 kg', '52', '', '']);
  const r = parsePrices('name,size,price,aisle,in stock\nPechay,¼ kg,28,Vegetables,yes\n"Mega sardines",155 g,24,Canned,no\nOkra,,abc,,\n,,5');
  assert.equal(r.prices.pechay, 28); assert.equal(r.added[0].name, 'Mega sardines'); assert.equal(r.added[0].per.toFixed(2), '15.48');
  assert.deepEqual(r.out, ['x-mega-sardines-155-g']); assert.equal(r.errors.length, 2);
});
test('bill leaves out unpriced and sold-out items, and applies a deal once', () => {
  const t = { basket: { pechay: { qty: 2 }, malunggay: { qty: 1 } }, got: [], meals: { tinola: 4 } };
  const b = bill(t, ITEMS, { tinola: 20 });
  assert.equal(b.total.toFixed(2), (24.61 * 2 - 20).toFixed(2)); assert.equal(b.gaps, 1);
  assert.deepEqual(demand([t, t])[0], { id: 'pechay', qty: 4 });
});
