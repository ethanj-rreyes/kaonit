// Opening, role choice, accounts and the setup steps.
import { APP } from '../config.js';
import { ALLERGENS } from '../data/items.js';
import { KITCHEN } from '../data/recipes.js';
import { CONDITIONS, SOURCES, TRIGGERS } from '../data/rules.js';
import { AVOID, GOALS } from '../domain/fit.js';
import { I, icon, tabIcon } from './icons.js';
import { esc, picks, source, whole } from './html.js';
import { plate } from './plate.js';

const mark = `<div class="logo">${plate([0.5, 0.25, 0.25])}<b>${APP.name}</b></div>`;
export const back = (label = 'Back') => `<button type="button" class="bk" data-do="back">${icon(I.left, 20)}${label}</button>`;

export const opening = () => `<div id="open" aria-hidden="true">${plate([0.5, 0.25, 0.25])}<p>${APP.name}</p></div>`;

export const roleView = () => `<div class="start">${mark}<h1>What brings you here?</h1>
${[['home', 'meals', 'Plan meals', 'Find food that fits your health, day and budget'], ['store', 'shop', 'Sell groceries', 'Set your prices and see what people need'], ['diet', 'ask', 'Give nutrition advice', 'Answer questions people choose to send']]
  .map(([r, i, t, d]) => `<button class="role" data-do="role" data-role="${r}">${tabIcon(i)}<span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>`;

export const peopleView = (s) => `<div class="start">${back()}<h1>Who’s eating?</h1>
${s.people.map((p) => `<button class="role" data-do="signin" data-id="${p.id}"><i class="av">${esc(p.name[0])}</i><span><b>${esc(p.name)}</b><small>${p.goal === 'none' ? 'Easy everyday meals' : GOALS[p.goal]}, ${whole(p.budget)} a week</small></span></button>`).join('')}
<button class="btn" data-do="newprofile">Create your profile</button><p class="fine">Trisha, Marco and Paolo are made up for the demo.</p></div>`;

export const TIMES = [[20, '20 minutes'], [30, '30 minutes'], [45, '45 minutes'], [60, '1 hour'], [90, '1½ hours']];
const opts = (o) => Object.entries(o).map(([k, v]) => [k, v.label ?? v]);

/** The same fields serve the setup steps and the You tab. */
export const FIELDS = {
  food: (p) => `<fieldset><legend>What do you want more or less of?</legend>${picks('goal', 'radio', opts(GOALS), p.goal)}</fieldset>
<fieldset><legend>Any allergies?</legend>${picks('allergies', 'checkbox', opts(ALLERGENS), p.allergies)}</fieldset>
<fieldset><legend>Anything you don’t eat?</legend>${picks('avoid', 'checkbox', opts(AVOID), p.avoid)}</fieldset>`,
  health: (p) => {
    const c = CONDITIONS[p.condition];
    return `<fieldset><legend>Is there a condition we should plan around?</legend>${picks('condition', 'radio', opts(CONDITIONS), p.condition)}</fieldset>
${p.condition === 'diabetes' ? `<fieldset><legend>Do you take insulin or diabetes medicine?</legend>${picks('medicine', 'radio', [['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']], p.medicine)}</fieldset>${p.medicine && p.medicine !== 'no' ? `<p class="note">Changing how many carbs you eat can change your blood sugar. Your plans keep one cup of rice until you tell us your doctor agreed.</p>` : ''}` : ''}
${p.condition === 'gerd' ? `<fieldset><legend>What sets it off for you?</legend>${picks('triggers', 'checkbox', opts(TRIGGERS), p.triggers)}</fieldset><p class="fine">Tomato, high-fat and spicy food are on the National Nutrition Council’s list. The others are for your own triggers. ${source('gerd')}</p>` : ''}
${c.mode === 'refer' ? `<p class="note">${c.say}${c.source ? ` ${source(c.source)}` : ''}</p>` : ''}
${p.age === '13' && p.condition !== 'none' ? '<p class="note">Go through this with a parent or guardian and your doctor before you change what you eat.</p>' : ''}
<p class="fine">Only you can see this. Friends and stores can’t.</p>`;
  },
  day: (p) => `<fieldset><legend>How long do you have to cook?</legend>${picks('time', 'radio', TIMES, p.time)}</fieldset>
<fieldset><legend>What can you cook with?</legend>${picks('kitchen', 'checkbox', opts(KITCHEN), p.kitchen)}</fieldset><p class="err" id="e-kitchen" aria-live="polite">${p.kitchen.length ? '' : 'Every recipe here needs a stove or an oven'}</p>`,
  budget: (p) => `<label class="fld" for="budget">Weekly food budget</label><div class="money"><span>₱</span><input id="budget" name="budget" type="number" inputmode="numeric" min="50" max="100000" step="50" value="${p.budget}" aria-describedby="e-budget"></div><p class="err" id="e-budget" aria-live="polite"></p>`,
};
export const STEPS = [
  { title: 'First, about you', body: (p) => `<label class="fld" for="name">Name</label><input id="name" name="name" maxlength="30" autocomplete="off" value="${esc(p.name)}" aria-describedby="e-name"><p class="err" id="e-name" aria-live="polite"></p><fieldset><legend>Age</legend>${picks('age', 'radio', [['13', '13 to 17'], ['18', '18 or older']], p.age)}</fieldset>` },
  { title: 'What you like to eat', body: FIELDS.food },
  { title: 'Your health', body: FIELDS.health },
  { title: 'Your day', body: FIELDS.day },
  { title: 'Your budget', body: FIELDS.budget },
  { title: 'Eat with someone?', body: (p) => `<p>Use a friend’s code to share one basket. They get to say yes first.</p><label class="fld" for="code">Friend code</label><input id="code" name="code" placeholder="KOI-000" autocapitalize="characters" autocomplete="off" maxlength="7" value="${esc(p.code)}" aria-describedby="e-code"><p class="err" id="e-code" aria-live="polite"></p><p class="fine">No code? Leave it empty. You’ll get your own to share.</p>` },
];
export function setupErrors(s) {
  const p = s.draft, e = {};
  if (s.step === 0 && !p.name.trim()) e.name = 'Enter your name';
  if (s.step === 3 && !p.kitchen.length) e.kitchen = 'Choose at least one. Every recipe here needs a stove or an oven';
  if (s.step === 4 && !(p.budget >= 50)) e.budget = 'Enter at least ₱50';
  if (s.step === 5 && p.code && !s.tables.some((t) => t.code === p.code)) e.code = 'We can’t find that code. Check it with your friend';
  return e;
}
export const setupView = (s) => {
  const step = STEPS[s.step], last = s.step === STEPS.length - 1;
  return `<form class="start" id="setup" novalidate>${back()}<div class="prog" role="progressbar" aria-label="Setup" aria-valuemin="1" aria-valuemax="${STEPS.length}" aria-valuenow="${s.step + 1}"><i style="width:${((s.step + 1) / STEPS.length) * 100}%"></i></div>
<h1>${step.title}</h1>${step.body(s.draft, s)}<button class="btn">${last ? (s.draft.code ? 'Finish and ask to join' : 'Start eating') : 'Next'}</button></form>`;
};
export { SOURCES };
