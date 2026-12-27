// Screens are plain functions that return HTML, so what each person can see is testable without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { actions, demoState } from '../src/state/store.js';
import { householdView } from '../src/ui/household.js';
import { storeView } from '../src/ui/storeView.js';
import { dietitianView } from '../src/ui/dietitian.js';

const LEAK = /diabet|plate method|cdc\.gov/i;
const TABS = ['meals', 'basket', 'home'];
// The condition menu lists every option for the viewer's own profile, so it is removed before checking.
const text = (html) => html.replace(/<select id="cond-[\s\S]*?<\/select>/g, '');

test('Trisha sees no sign of Marco\'s condition on any tab', () => {
  for (const tab of TABS) assert.doesNotMatch(text(householdView(actions.set(demoState(), { tab, viewer: 'trisha' }))), LEAK, tab);
});

test('meals never carry a warning that no dietitian has checked them', () => {
  assert.doesNotMatch(householdView(demoState()), /not yet checked|waiting for review/i);
});

test('Marco sees his own reason with its source', () => {
  assert.match(householdView(actions.set(demoState(), { viewer: 'marco' })), /plate method[\s\S]*cdc\.gov/);
});

test('the store never sees people or health details', () => {
  assert.doesNotMatch(storeView(demoState()), /diabet|plate method|Marco|Trisha/i);
});

test('the dietitian sees nothing until someone asks', () => {
  assert.doesNotMatch(dietitianView(demoState()), /Marco|Trisha|Diabet|tinola/i);
  assert.match(dietitianView(actions.ask(demoState(), 'marco', 'Is this okay?')), /Marco asks[\s\S]*Diabetes/);
});

test('asking shares only the asker\'s health details', () => {
  assert.doesNotMatch(dietitianView(actions.ask(demoState(), 'trisha', 'Enough protein?')), LEAK);
});

test('a question and its replies stay private to the person who asked', () => {
  let s = actions.reply(actions.ask(demoState(), 'marco', 'Is this okay for diabetes?'), 'Your carbs look steady.');
  s = actions.set(actions.review(s, 'tinola', { status: 'okay', note: 'Good for diabetes' }), { viewer: 'trisha' });
  for (const tab of TABS) assert.doesNotMatch(text(householdView(actions.set(s, { tab }))), /diabetes|carbs look/i, tab);
  assert.match(householdView(actions.set(s, { tab: 'basket', viewer: 'marco' })), /Your carbs look steady/);
});

test('typed names and notes cannot inject markup', () => {
  let s = actions.addMember(demoState(), '<img src=x onerror=alert(1)>');
  s = actions.review(s, 'tinola', { status: 'okay', note: '<script>bad()</script>' });
  s = actions.reply(actions.ask(s, 'trisha', '<script>q()</script>'), '<script>r()</script>');
  for (const html of [...TABS.map((tab) => householdView(actions.set(s, { tab }))), dietitianView(s)]) assert.doesNotMatch(html, /<img src=x|<script>/);
});
