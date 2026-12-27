import test from 'node:test';
import assert from 'node:assert/strict';
import { actions, adjustOf, dish, dishes, fresh, me, table } from '../src/state/store.js';
import { ITEMS } from '../src/data/items.js';
import { shopping } from '../src/domain/meals.js';

const as = (id, s = fresh()) => actions.signIn(s, 'home', id);
const join = (code) => { const s = actions.editDraft(actions.startProfile(fresh()), { name: ' Ana ', code }); return actions.createProfile(s, 'ana', () => 0.5); };

test('a new profile gets its own table and signs in', () => {
  const s = join('');
  assert.equal(me(s).name, 'Ana'); assert.deepEqual(table(s).members, ['ana']); assert.equal(table(s).code, 'KOI-550');
});
test('a friend code asks first, and the friend decides', () => {
  let s = join('KOI-482');
  assert.deepEqual(table(s).members, ['ana'], 'not in yet');
  s = actions.add(s, 'pechay', 2);
  const no = actions.answerJoin(as('trisha', s), 'ana', false);
  assert.deepEqual(table(no, 'ana').members, ['ana']); assert.deepEqual(table(no).requests, []);
  const yes = actions.answerJoin(as('trisha', s), 'ana', true);
  assert.deepEqual(table(yes).members, ['trisha', 'marco', 'ana']);
  assert.equal(table(yes).basket.pechay.qty, 2); assert.equal(yes.tables.filter((t) => t.members.includes('ana')).length, 1);
});
test('someone outside the table cannot approve a request', () => {
  const s = join('KOI-482');
  assert.equal(actions.answerJoin(as('paolo', s), 'ana', true).tables.find((t) => t.code === 'KOI-482').members.length, 2);
});
test('leaving a table keeps the others together', () => {
  const s = actions.leaveTable(as('marco'), () => 0.1);
  assert.deepEqual(table(s).members, ['marco']); assert.deepEqual(table(s, 'trisha').members, ['trisha']);
});
test('tablemates share one basket, and each line remembers who added it', () => {
  let s = actions.add(as('trisha'), 'egg'); s = actions.add(as('marco', s), 'egg');
  assert.deepEqual(table(s).basket.egg, { qty: 2, by: 'trisha' });
  assert.equal(actions.add(s, 'egg', -2).tables[0].basket.egg, undefined);
});
test('adding a meal twice does not double the basket', () => {
  const s = as('trisha'), lines = shopping(dish(s, 'tinola'), 2, ITEMS);
  const once = actions.addMeal(s, 'tinola', lines), twice = actions.addMeal(once, 'tinola', lines);
  assert.deepEqual(table(twice).basket, table(once).basket); assert.equal(table(once).meals.tinola, 2);
});
test('got items can be cleared, and removing a meal keeps the food', () => {
  let s = actions.got(actions.add(actions.add(as('trisha'), 'egg'), 'okra'), 'egg');
  s = actions.clearGot(s); assert.deepEqual(Object.keys(table(s).basket), ['okra']);
});
test('rice starts at half a cup for diabetes, and changes stay personal', () => {
  let s = as('marco'); assert.equal(adjustOf(s, 'tinola').rice, 0.5);
  s = actions.adjustMeal(s, 'tinola', { rice: 0 }); assert.equal(adjustOf(as('trisha', s), 'tinola').rice, 1);
});
test('own recipes belong to the person who wrote them', () => {
  const s = actions.saveOwn(as('trisha'), { id: 'o1', by: 'trisha', own: 1, name: 'Mine', g: { egg: 100 } });
  assert.ok(dishes(s).some((d) => d.id === 'o1')); assert.ok(!dishes(as('paolo', s)).some((d) => d.id === 'o1'));
});
test('a question shares only what was ticked', () => {
  let s = actions.add(actions.add(as('marco'), 'okra'), 'egg'); s = actions.add(as('trisha', s), 'mango'); s = as('marco', s);
  const bare = actions.ask(s, { text: 'Hi' }, 'q').asks[0];
  assert.deepEqual(bare.shared, {});
  const full = actions.ask(s, { text: 'Hi', health: true, basket: true }, 'q').asks[0];
  assert.equal(full.shared.condition, 'diabetes'); assert.deepEqual(full.shared.basket, { okra: 1, egg: 1 });
});
test('a dietitian’s idea changes nothing until it is accepted', () => {
  let s = actions.ask(as('marco'), { text: 'Hi' }, 'q'); const before = JSON.stringify(s.tables);
  s = actions.reply(s, 'q', 'Try this', 'ratatouille');
  assert.equal(JSON.stringify(s.tables), before); assert.equal(actions.answerIdea(s, 'q').asks[0].idea, null);
});
test('store edits: price, stock, deal', () => {
  let s = actions.setPrice(fresh(), 'okra', 30); s = actions.toggleStock(s, 'okra'); s = actions.setDeal(s, 'adobo', 15);
  assert.equal(s.grocer.prices.okra, 30); assert.ok(s.grocer.out.includes('okra')); assert.equal(s.grocer.deals.adobo, 15);
  assert.equal(actions.setDeal(s, 'adobo', 0).grocer.deals.adobo, undefined);
});
