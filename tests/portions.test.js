import test from 'node:test';
import assert from 'node:assert/strict';
import { FOODS } from '../src/data/foods.js';
import { RECIPES, SUBSTITUTES } from '../src/data/recipes.js';
import { applySwaps, followsPlateMethod, plateShares, portionFor } from '../src/domain/portions.js';
import { nutritionOf } from '../src/domain/nutrition.js';

const get = (id) => RECIPES.find((r) => r.id === id);
const usual = { condition: 'none', activity: 'usual' };
const diabetes = { condition: 'diabetes', activity: 'usual' };

test('every recipe and substitute uses a known food with the same role', () => {
  for (const r of RECIPES) for (const f of Object.keys(r.items)) assert.ok(FOODS[f], `${r.id}: ${f}`);
  for (const [f, subs] of Object.entries(SUBSTITUTES)) for (const s of subs) assert.equal(FOODS[s].part, FOODS[f].part, `${f} -> ${s}`);
});

test('nutrition is grams times the USDA value', () => {
  const n = nutritionOf({ chicken: 200, rice: 100 });
  assert.ok(Math.abs(n.protein - (2 * 19.66 + 2.69)) < 0.001);
  assert.ok(Math.abs(n.carbs - 28.17) < 0.001);
});

test('a missing nutrient value is reported, not counted as zero silently', () => {
  assert.deepEqual(nutritionOf({ sitaw: 50 }).gaps, { fiber: ['sitaw'] });
});

test('diabetes portions follow the plate method for separable dishes', () => {
  for (const r of RECIPES.filter((x) => !['arroz', 'kalabasa'].includes(x.id))) {
    const items = portionFor(r, diabetes);
    assert.ok(followsPlateMethod(items), `${r.id} ${JSON.stringify(plateShares(items))}`);
  }
});

test('dishes that cannot be portioned fail the plate check', () => {
  assert.equal(followsPlateMethod(portionFor(get('arroz'), diabetes)), false);
  assert.equal(followsPlateMethod(portionFor(get('kalabasa'), diabetes)), false);
});

test('active members get more rice and protein, not more vegetables', () => {
  const a = portionFor(get('tinola'), { ...usual, activity: 'active' });
  const b = portionFor(get('tinola'), usual);
  assert.ok(a.rice > b.rice && a.chicken > b.chicken);
  assert.equal(a.sayote, b.sayote);
});

test('a swap replaces the food and merges with one already in the dish', () => {
  assert.equal(applySwaps(get('tinola'), { malunggay: 'pechay' }).items.pechay, 25);
  assert.equal(applySwaps(get('tokwa'), { karot: 'pechay' }).items.pechay, 160);
  assert.equal(get('tinola').items.malunggay, 25, 'original recipe is untouched');
});
