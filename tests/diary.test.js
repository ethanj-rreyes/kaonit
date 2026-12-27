import assert from 'node:assert/strict';
import test from 'node:test';
import { DAY, week } from '../src/domain/diary.js';
import { serving } from '../src/domain/meals.js';
import { actions, adjustOf, dish, fresh, table } from '../src/state/store.js';

const NOW = Date.now(), as = (id) => ({ ...actions.signIn(fresh(), 'home', id), log: [] });

test('a week averages only what recipes list', () => {
  let s = as('marco'); s = actions.ate(actions.ate(s, 'tinola', NOW - DAY), 'chili', NOW - 2 * DAY);
  const w = week(s.log, 'marco', NOW), [t, c] = ['tinola', 'chili'].map((id) => serving(dish(s, id), adjustOf(s, id)));
  assert.equal(w.average.protein.value, (t.protein + c.protein) / 2);
  assert.equal(w.average.fiber.of, 1);
  assert.equal(w.average.sodium.value, c.sodium);
  assert.equal(w.percent.reduce((a, b) => a + b), 100);
});
test('older meals and other people’s meals are left out', () => {
  let s = as('marco'); s = actions.ate(s, 'tinola', NOW - 8 * DAY);
  assert.equal(week(s.log, 'marco', NOW), null);
  assert.equal(week(actions.ate(s, 'tinola', NOW).log, 'trisha', NOW), null);
});
test('cooking logs a serving for each person at the table who can eat it', () => {
  let s = as('trisha'); s = actions.signIn(actions.editMe(s, { allergies: ['egg'] }), 'home', 'marco');
  s = actions.cooked(actions.addMeal(actions.addMeal(s, 'adobo', []), 'tinola', []), 'adobo', NOW);
  assert.deepEqual(s.log.map((e) => e.by), ['marco']);
  assert.deepEqual(Object.keys(table(s).meals), ['tinola']);
  s = actions.cooked(s, 'tinola', NOW + 1);
  assert.deepEqual(s.log.slice(1).map((e) => e.by).sort(), ['marco', 'trisha']);
});
test('people can only remove their own meals', () => {
  let s = actions.ate(as('marco'), 'tinola', NOW); const id = s.log[0].id;
  assert.equal(actions.forgetMeal({ ...s, me: 'trisha' }, id).log.length, 1);
  assert.equal(actions.forgetMeal(s, id).log.length, 0);
});
