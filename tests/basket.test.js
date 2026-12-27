import test from 'node:test';
import assert from 'node:assert/strict';
import { FOODS } from '../src/data/foods.js';
import { RECIPES } from '../src/data/recipes.js';
import { STORES } from '../src/data/catalog.js';
import { addSwap, buildBasket, cheaperSwaps, needsForPlan, pickItem, safeSubstitutes, toBuy } from '../src/domain/basket.js';
import { parseCatalog, mergeCatalog } from '../src/domain/catalogImport.js';

const person = (over = {}) => ({ id: 'a', name: 'Ana', activity: 'usual', goal: 'none', allergies: [], condition: 'none', triggers: [], ...over });
const members = [person()];
const household = { members, maxMinutes: 60, tools: ['stove', 'rice cooker'] };
const items = STORES[0].items;
const base = { plan: { tinola: 1 }, recipes: RECIPES, members, items };

test('buying weight accounts for peel and for dry rice', () => {
  assert.ok(Math.abs(toBuy('malunggay', 62) - 100) < 0.01);
  assert.ok(Math.abs(toBuy('rice', 100) - 35.2) < 0.01);
});

test('needs grow with people and with times cooked', () => {
  const one = needsForPlan({ tinola: 1 }, RECIPES, members).chicken;
  assert.ok(Math.abs(needsForPlan({ tinola: 2 }, RECIPES, members).chicken - 2 * one) < 1e-9);
  assert.ok(Math.abs(needsForPlan({ tinola: 1 }, RECIPES, [person(), person({ id: 'b' })]).chicken - 2 * one) < 1e-9);
});

test('a member who needs a dietitian first adds nothing to the basket', () => {
  assert.deepEqual(needsForPlan({ tinola: 1 }, RECIPES, [person({ condition: 'other' })]), {});
});

test('packs are rounded up and the cheapest cover wins', () => {
  const shelf = [{ food: 'egg', pack: 330, price: 57, stock: true }, { food: 'egg', pack: 660, price: 105, stock: true }];
  assert.deepEqual([pickItem('egg', 331, shelf).cost, pickItem('egg', 330, shelf).packs], [105, 1]);
  assert.equal(pickItem('egg', 10, [{ food: 'egg', pack: 330, price: 57, stock: false }]), null);
});

test('total equals the sum of its lines, less bundles', () => {
  const b = buildBasket({ ...base, bundles: { tinola: 20 } });
  assert.equal(b.subtotal, b.lines.reduce((s, l) => s + l.cost, 0));
  assert.equal(b.total, b.subtotal - 20);
});

test('out-of-stock food is reported missing and a swap fixes it', () => {
  assert.deepEqual(buildBasket(base).missing.map((m) => m.food), ['malunggay']);
  assert.equal(buildBasket({ ...base, swaps: { tinola: { malunggay: 'pechay' } } }).missing.length, 0);
});

test('things already at home cost nothing', () => {
  assert.equal(buildBasket({ ...base, have: ['oil'] }).lines.find((l) => l.food === 'oil').cost, 0);
});

test('substitutes never bring in an allergen', () => {
  const allergic = { ...household, members: [person({ allergies: ['soy'] })] };
  assert.ok(!safeSubstitutes('chicken', RECIPES[0], allergic, items).includes('tofu'));
  assert.ok(safeSubstitutes('chicken', RECIPES[0], household, items).includes('tofu'));
});

test('cheaper swaps really lower the total', () => {
  const list = cheaperSwaps(base, household);
  assert.ok(list.length > 0);
  const s = list[0];
  const after = buildBasket({ ...base, swaps: { [s.id]: { [s.from]: s.to } } });
  assert.equal(buildBasket(base).total - after.total, s.saving);
});

test('swapping twice points back to the original ingredient', () => {
  const once = addSwap({}, 'malunggay', 'pechay');
  assert.deepEqual(addSwap(once, 'pechay', 'kangkong'), { malunggay: 'kangkong' });
  assert.deepEqual(addSwap(once, 'pechay', 'malunggay'), {});
});

test('catalog import keeps good rows and explains bad ones', () => {
  const { items: got, errors } = parseCatalog('food,name,pack,price,stock\nmalunggay,Fresh leaves,100,15,yes\nTalong,,500,0\nmystery,X,1,1');
  assert.equal(got.length, 1);
  assert.equal(got[0].food, 'malunggay');
  assert.equal(errors.length, 2);
  const merged = mergeCatalog(items, got);
  assert.equal(merged.filter((i) => i.food === 'malunggay').length, 1);
  assert.equal(merged.length, items.length);
});

test('store items all map to a food with nutrition data', () => {
  for (const s of STORES) for (const i of s.items) assert.ok(FOODS[i.food] && i.pack > 0 && i.price > 0, i.name);
});
