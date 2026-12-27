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

test('the review badge looks the same whether or not anyone has a condition', () => {
  const plain = actions.setMember(demoState(), 'marco', { condition: 'none' });
  assert.match(householdView(demoState()), /Not yet checked by a dietitian/);
  assert.match(householdView(plain), /Not yet checked by a dietitian/);
});

test('Marco sees his own reason with its source', () => {
  assert.match(householdView(actions.set(demoState(), { viewer: 'marco' })), /plate method[\s\S]*cdc\.gov/);
});

test('the store never sees people or health details', () => {
  assert.doesNotMatch(storeView(demoState()), /diabet|plate method|Marco|Trisha/i);
});

test('the dietitian sees details only while sharing is on', () => {
  assert.match(dietitianView(demoState()), /Diabetes/);
  assert.doesNotMatch(dietitianView(actions.set(demoState(), { shared: false })), /Marco|Diabet|tinola/i);
});

test('typed names and notes cannot inject markup', () => {
  let s = actions.addMember(demoState(), '<img src=x onerror=alert(1)>');
  s = actions.review(s, 'tinola', { status: 'approved', note: '<script>bad()</script>' });
  for (const html of [...TABS.map((tab) => householdView(actions.set(s, { tab }))), dietitianView(s)]) assert.doesNotMatch(html, /<img src=x|<script>/);
});
