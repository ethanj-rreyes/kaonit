import test from 'node:test';
import assert from 'node:assert/strict';
import { actions, demoState } from '../src/state/store.js';

test('actions never change the state they are given', () => {
  const s = demoState(), before = JSON.stringify(s);
  actions.swap(s, 'tinola', 'malunggay', 'pechay');
  actions.setMember(s, 'marco', { condition: 'none' });
  actions.setItem(s, 'malunggay', { stock: true });
  actions.cook(s, 'tinola', 0);
  assert.equal(JSON.stringify(s), before);
});

test('changing a reviewed meal cancels only that review', () => {
  let s = actions.review(demoState(), 'tinola', { status: 'approved' });
  s = actions.review(s, 'tokwa', { status: 'approved' });
  s = actions.swap(s, 'tinola', 'malunggay', 'pechay');
  assert.deepEqual(Object.keys(s.reviews), ['tokwa']);
});

test('changing a person cancels every review, changing the budget does not', () => {
  const s = actions.review(demoState(), 'tinola', { status: 'approved' });
  assert.deepEqual(actions.setMember(s, 'marco', { activity: 'active' }).reviews, {});
  assert.equal(actions.setBudget(s, 2500).reviews.tinola.status, 'approved');
});

test('a household always keeps one person, and a valid viewer', () => {
  let s = actions.removeMember(demoState(), 'trisha');
  assert.equal(s.viewer, 'marco');
  assert.equal(actions.removeMember(s, 'marco').household.members.length, 1);
});

test('cooking a meal zero times removes it from the plan', () => {
  assert.equal('tinola' in actions.cook(demoState(), 'tinola', 0).plan, false);
});

test('consulting is optional, and leaving the household ends it', () => {
  assert.equal(demoState().consult, null);
  const s = actions.ask(demoState(), 'marco', 'Is this okay?');
  assert.equal(actions.endConsult(s).consult, null);
  assert.equal(actions.removeMember(s, 'marco').consult, null);
  assert.equal(actions.reply(demoState(), 'hello').consult, null, 'no reply without a question');
});
