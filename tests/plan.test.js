import assert from 'node:assert/strict';
import test from 'node:test';
import { blocks, lacks } from '../src/domain/fit.js';
import { shares } from '../src/domain/meals.js';
import { coverage, makePlan, planAdjust, priceOf, swapMeal, tableBudget, withMeals } from '../src/state/planner.js';
import { actions, dish, fresh, me, table } from '../src/state/store.js';

const as = (id, patch = {}) => actions.editMe(actions.signIn(fresh(), 'home', id), patch);

test('a plan suits the person, fits the budget and never repeats a meal', () => {
  for (const [id, patch] of [['trisha', {}], ['marco', {}], ['paolo', {}], ['paolo', { allergies: ['egg', 'milk', 'wheat', 'fish'], avoid: ['pork'] }], ['marco', { condition: 'bp' }], ['marco', { store: 'grocer' }], ['paolo', { budget: 150 }], ['trisha', { condition: 'gerd', triggers: ['tomato', 'spicy'] }]]) {
    const s = as(id, patch), { ids } = makePlan(s, { size: 7 });
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(priceOf(s, ids).total <= tableBudget(s), `${id} over budget`);
    for (const m of ids) { assert.deepEqual(blocks(dish(s, m), me(s)), []); assert.ok(!dish(s, m).time || dish(s, m).time <= me(s).time); assert.deepEqual(lacks(dish(s, m), me(s)), []); }
  }
});
test('the sample people each get five meals', () => {
  for (const id of ['trisha', 'marco', 'paolo']) assert.equal(makePlan(as(id)).ids.length, 5, id);
});
test('plates in a diabetes plan are close to half vegetables', () => {
  const s = as('marco');
  for (const id of makePlan(s).ids) { const d = dish(s, id); assert.ok(shares(d, planAdjust(s, d))[0] >= 0.45, id); }
});
test('a tablemate’s allergy is respected', () => {
  let s = as('trisha', { allergies: ['egg', 'soy'] }); s = actions.signIn(s, 'home', 'marco');
  for (const id of makePlan(s, { size: 7 }).ids) assert.deepEqual(blocks(dish(s, id), s.people.find((p) => p.id === 'trisha')), []);
});
test('no plan for conditions we refer', () => assert.equal(makePlan(as('marco', { condition: 'other' })), null));
test('a swap changes one meal and keeps the rest', () => {
  let s = as('marco'); s = { ...s, plan: makePlan(s) };
  const next = swapMeal(s, s.plan.ids[1]);
  assert.notEqual(next.ids[1], s.plan.ids[1]);
  assert.deepEqual(next.ids.filter((_, i) => i !== 1), s.plan.ids.filter((_, i) => i !== 1));
});
test('adding a plan costs what the plan said and changes nothing before that', () => {
  const s = as('marco'), { ids } = makePlan(s), said = priceOf(s, ids).total, next = withMeals(s, ids);
  assert.deepEqual(table(s).basket, {});
  assert.deepEqual(Object.keys(table(next).meals), ids);
  assert.equal(priceOf(next, []).total, said);
});
test('plans fill missing food groups when the budget and allergies allow', () => {
  for (const id of ['trisha', 'marco', 'paolo']) { const s = as(id), p = makePlan(s); assert.ok(coverage(s, p.ids, p.extras).length >= (id === 'paolo' ? 5 : 7), `${id}: ${coverage(s, p.ids, p.extras)}`); assert.ok(priceOf(s, p.ids, p.extras).total <= tableBudget(s)); }
  const s = as('paolo'), p = makePlan(s); assert.ok(!p.extras.includes('egg'), 'egg allergy');
});
test('high blood pressure plans only use meals that list their salt', () => {
  const s = as('marco', { condition: 'bp' }), { ids } = makePlan(s);
  assert.ok(ids.length >= 3); for (const id of ids) assert.ok(dish(s, id).e.some((x) => x[0] === 'Sodium' && x[1] != null), id);
});
