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

test('a dietitian\'s idea changes nothing until the household accepts it', () => {
  const asked = actions.suggest(actions.ask(demoState(), 'marco', 'Okay?'), 'tinola', 'malunggay', 'pechay');
  assert.deepEqual(asked.swaps, {});
  const skipped = actions.answerIdea(asked, 'tinola', 'malunggay', false);
  assert.deepEqual([skipped.swaps, skipped.consult.ideas], [{}, []]);
  const tried = actions.answerIdea(asked, 'tinola', 'malunggay', true);
  assert.deepEqual([tried.swaps.tinola, tried.consult.ideas], [{ malunggay: 'pechay' }, []]);
});

test('a newer idea for the same ingredient replaces the older one', () => {
  let s = actions.suggest(actions.ask(demoState(), 'marco', 'Okay?'), 'tinola', 'malunggay', 'pechay');
  s = actions.suggest(s, 'tinola', 'malunggay', 'kangkong');
  assert.deepEqual(s.consult.ideas.map((i) => i.to), ['kangkong']);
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

test('a store account edits its own shelves, not the store a household shops at', () => {
  const s = actions.setItem(actions.signIn(demoState(), 'store', 'kanto'), 'egg', { price: 1 });
  const price = (id) => s.stores.find((x) => x.id === id).items.find((i) => i.id === 'egg').price;
  assert.equal(price('kanto'), 1);
  assert.equal(price('sunrise'), demoState().stores[0].items.find((i) => i.id === 'egg').price);
  assert.equal(s.storeId, 'sunrise');
});
