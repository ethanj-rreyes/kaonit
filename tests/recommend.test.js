import test from 'node:test';
import assert from 'node:assert/strict';
import { RECIPES } from '../src/data/recipes.js';
import { CONDITIONS, SOURCES } from '../src/data/rules.js';
import { blockers, plannedMembers, recommend, visibleTo } from '../src/domain/recommend.js';

const person = (over = {}) => ({ id: 'a', name: 'Ana', activity: 'usual', goal: 'none', allergies: [], condition: 'none', triggers: [], ...over });
const home = (members, over = {}) => ({ members, maxMinutes: 60, tools: ['stove', 'rice cooker'], ...over });
const ids = (list) => list.map((x) => x.recipe.id);

test('allergens always remove a dish, including ones hidden in seasonings', () => {
  const { shown } = recommend(RECIPES, home([person({ allergies: ['fish'] })]));
  assert.ok(!ids(shown).includes('sinigang'));
  assert.ok(!ids(shown).includes('tinola'), 'patis is fish');
});

test('diabetes removes dishes that cannot fit the plate method and cites the source', () => {
  const { shown, hidden } = recommend(RECIPES, home([person({ condition: 'diabetes' })]));
  assert.deepEqual(ids(hidden).sort(), ['arroz', 'kalabasa']);
  assert.ok(hidden.every((h) => h.blockers[0].source === 'cdcPlan'));
  assert.ok(shown.every((s) => s.reasons.some((r) => r.source === 'cdcPlan')));
});

test('reflux only removes the triggers the person picked', () => {
  const without = recommend(RECIPES, home([person({ condition: 'gerd' })]));
  assert.equal(without.hidden.length, 0);
  const acidic = recommend(RECIPES, home([person({ condition: 'gerd', triggers: ['acidic'] })]));
  assert.ok(!ids(acidic.shown).includes('sinigang'));
  assert.ok(ids(acidic.shown).includes('tinola'));
});

test('time and equipment limits apply to the whole household', () => {
  const quick = recommend(RECIPES, home([person()], { maxMinutes: 20 }));
  assert.ok(quick.shown.every((s) => s.recipe.minutes <= 20));
  const cooker = recommend(RECIPES, home([person()], { tools: ['rice cooker'] }));
  assert.deepEqual(ids(cooker.shown).sort(), ['arroz', 'tilapia']);
});

test('conditions that need a professional are never planned by the app', () => {
  for (const [id, c] of Object.entries(CONDITIONS)) {
    assert.equal(plannedMembers([person({ condition: id })]).length, c.mode === 'refer' ? 0 : 1, id);
  }
});

test('every rule the app applies by itself has a source', () => {
  for (const c of Object.values(CONDITIONS)) if (c.mode === 'plan') assert.ok(SOURCES[c.source]?.url.startsWith('https://'));
});

test('a housemate never sees another person\'s health reason', () => {
  const h = home([person(), person({ id: 'b', name: 'Ben', condition: 'diabetes' })]);
  const { shown, hidden } = recommend(RECIPES, h);
  for (const list of [shown[0].reasons, hidden[0].blockers]) {
    const seen = visibleTo('a', list).map((r) => r.text + (r.source ?? '')).join(' ');
    assert.ok(!/Ben|plate method|cdcPlan/.test(seen), seen);
  }
  assert.ok(visibleTo('b', shown[0].reasons).some((r) => r.source === 'cdcPlan'));
});

test('a protein goal ranks higher-protein dishes first', () => {
  const { shown } = recommend(RECIPES, home([person({ goal: 'protein' })]));
  assert.ok(shown[0].score >= shown.at(-1).score);
  assert.equal(shown[0].score, 1);
});

test('blockers is empty for a suitable dish', () => {
  assert.deepEqual(blockers(RECIPES[0], home([person()])), []);
});
