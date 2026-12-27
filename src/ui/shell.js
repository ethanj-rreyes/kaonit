// Everything around the screens: sign-in, top bar, tabs and the account menu.
import { APP, DIETITIAN } from '../config.js';
import { SOURCES } from '../data/rules.js';
import { esc, iconButton } from './dom.js';
import { icon } from './icons.js';
import { mark } from './brand.js';

export const accounts = (s) => [
  ...s.household.members.map((m) => ({ role: 'household', id: m.id, name: m.name, kind: 'Household' })),
  ...s.stores.map((x) => ({ role: 'store', id: x.id, name: x.name, kind: x.kind })),
  { role: 'dietitian', id: 'dietitian', name: DIETITIAN, kind: 'Dietitian' },
];
export const isCurrent = (s, a) => s.signedIn && a.role === s.role && (a.role === 'household' ? a.id === s.viewer : a.role === 'store' ? a.id === s.storeAccount : true);
const current = (s) => accounts(s).find((a) => isCurrent(s, a));
const initial = (name) => esc(name.trim()[0].toUpperCase());

const accountList = (s) => `<ul class="list accounts">${accounts(s).map((a) => `<li><button type="button" class="open" data-act="signIn" data-args="${esc(JSON.stringify([a.role, a.id]))}" aria-current="${isCurrent(s, a)}"><i class="avatar">${initial(a.name)}</i><span><b>${esc(a.name)}</b><small>${esc(a.kind)}</small></span></button>${isCurrent(s, a) ? icon('check') : ''}</li>`).join('')}</ul>`;

export const welcome = (s) => `<section class="welcome">${mark(72)}<h1>${esc(APP.name)}</h1><p>${esc(APP.tagline)}</p>
  <h2>Sign in</h2>${accountList(s)}<p class="fine">Preview with sample accounts, stores and prices.</p></section>`;

export function topBar(s) {
  const me = current(s);
  const left = s.role === 'household' && s.tab === 'meals' && s.open ? iconButton('open', [null], 'arrow-left', 'Back to this week') : `<span class="logo">${mark(24)}${esc(APP.name)}</span>`;
  return `${left}<button type="button" class="me" data-act="menu" data-args="[true]" aria-label="Account: ${esc(me.name)}"><i class="avatar">${initial(me.name)}</i></button>`;
}

const TABS = [['meals', 'Meals', 'utensils'], ['basket', 'Basket', 'shopping-basket'], ['ask', 'Ask', 'message-circle'], ['home', 'Household', 'users-round']];
export const tabBar = (s) => (s.role === 'household' ? TABS.map(([k, l, i]) => `<button type="button" data-act="tab" data-args='["${k}"]' aria-current="${s.tab === k ? 'page' : 'false'}">${icon(i)}${l}</button>`).join('') : '');

export const menu = (s) => `<div class="scrim" data-act="menu" data-args="[false]"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="menu-t">
  <div class="sheet-top"><h2 id="menu-t">Accounts</h2>${iconButton('menu', [false], 'x', 'Close')}</div>${accountList(s)}
  <details><summary>${icon('chevron-right', 16)}About ${esc(APP.name)}</summary><p>Nutrition values come from the <a href="${SOURCES.usda.url}" target="_blank" rel="noopener">USDA nutrient database</a>. Health rules link to CDC and NIDDK. ${esc(APP.name)} supports care from your doctor or dietitian and doesn't diagnose or replace it.</p><p>This is a preview. People, stores, prices and dietitian replies are samples.</p></details>
  <div class="sheet-end"><button type="button" class="link" data-act="signOut" data-args="[]">Sign out</button><button type="button" class="link" data-act="reset" data-args="[]">Clear my changes</button></div></div>`;
