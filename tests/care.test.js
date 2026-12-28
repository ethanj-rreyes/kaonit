import assert from 'node:assert/strict';
import test from 'node:test';
import { groupsFor, measures, needsDoctor, since } from '../src/domain/care.js';
import { week } from '../src/domain/diary.js';
import { RECIPES } from '../src/data/recipes.js';
import { exchangeText, forYou, notes, riceExchanges } from '../src/domain/fit.js';
import { RICE } from '../src/data/foods.js';
import { makePlan } from '../src/state/planner.js';
import { actions, adjustOf, dish, fresh, me } from '../src/state/store.js';

const as = (id, patch = {}) => actions.editMe(actions.signIn(fresh(), 'home', id), patch);

test('rice is not cut on diabetes medicine until a doctor agrees', () => {
  for (const medicine of ['yes', 'unsure', '']) {
    const s = as('marco', { medicine });
    assert.ok(needsDoctor(me(s))); assert.equal(adjustOf(s, 'tinola').rice, 1);
    const n = notes(dish(s, 'tinola'), me(s), adjustOf(s, 'tinola'));
    assert.ok(n.some((x) => /Ask your doctor/.test(x.text))); assert.ok(!n.some((x) => /Carbs are/.test(x.text) && x.fix));
    assert.equal(adjustOf(actions.editMe(s, { carbsOk: true }), 'tinola').rice, 0.5);
  }
  assert.equal(adjustOf(as('marco'), 'tinola').rice, 0.5);
});
test('changing medicine asks for the doctor again', () => {
  const s = actions.editMe(as('marco', { medicine: 'yes' }), { carbsOk: true });
  assert.ok(!needsDoctor(me(s))); assert.ok(needsDoctor(me(actions.editMe(s, { medicine: 'unsure' }))));
});
test('what stands out compares the week with the guides', () => {
  const s = as('marco'), M = Object.fromEntries(measures(week(s.log, 'marco'), me(s)).map((m) => [m.id, m]));
  assert.equal(M.veg.met, false); assert.deepEqual(M.groups.missing, ['fruit', 'egg', 'milk']); assert.equal(M.carb.met, false);
});
test('food groups someone is allergic to are never a goal', () => assert.ok(!groupsFor(me(as('paolo'))).includes('egg')));
test('progress counts only meals eaten since the plan', () => {
  let s = as('marco'); const now = Date.now(); s = actions.startCare(s, now);
  assert.equal(s.care.marco.before.veg, 29); assert.equal(since(s.log, me(s), s.care.marco, now), null);
  s = actions.ate(s, 'ratatouille', now + 1); assert.equal(since(s.log, me(s), s.care.marco, now + 2).meals.length, 1);
});
test('half a cup of rice is one rice exchange', () => { assert.equal(riceExchanges(RICE[2] / 2), 1); assert.equal(exchangeText(41), '2 rice exchanges'); });
test('a plan is still made on diabetes medicine, and only for the kitchen someone has', () => {
  const oven = (kitchen) => forYou(RECIPES, me(as('trisha', { kitchen })), () => ({ rice: 1, veg: 0 })).map((d) => d.id);
  assert.ok(!oven(['stove']).includes('burrito')); assert.ok(oven(['stove', 'oven']).includes('burrito')); assert.deepEqual(oven([]), []);
  const s = as('marco', { medicine: 'yes' }); assert.equal(makePlan(s).ids.length, 5);
});
test('a saved half cup is overridden while waiting for the doctor', () => {
  let s = actions.adjustMeal(as('marco'), 'tinola', { rice: 0.5 }); s = actions.editMe(s, { medicine: 'yes' });
  assert.equal(adjustOf(s, 'tinola').rice, 1);
});
test('food outside a recipe counts toward groups, not the plate', () => {
  let s = as('marco'); const before = week(s.log, 'marco'); s = actions.had(s, 'fruit', Date.now() - 1); const w = week(s.log, 'marco');
  assert.deepEqual(w.plate, before.plate); assert.equal(w.meals.length, before.meals.length);
  assert.ok(!measures(w, me(s)).find((m) => m.id === 'groups').missing.includes('fruit'));
});
