// Small helpers shared by every screen. Screens are plain functions that return HTML.
import { SOURCES } from '../data/rules.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`);
export const peso = (n) => `₱${n.toLocaleString('en-PH', Math.round(n * 100) % 100 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 })}`;
export const whole = (n) => `₱${Math.round(n).toLocaleString('en-PH')}`;
export const num = (n, d = 1) => n.toLocaleString('en-PH', { maximumFractionDigits: d });
export const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
export const source = (id) => link(SOURCES[id].url, SOURCES[id].name);
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const option = (v, l, on) => `<option value="${esc(v)}" ${String(v) === String(on) ? 'selected' : ''}>${l}</option>`;
export const select = (id, set, options, on, label) => `<label class="fld">${label}<select id="${id}" data-set="${set}">${options.map(([v, l]) => option(v, l, on)).join('')}</select></label>`;
/** Pick one or several. Uses real inputs, so keyboards and screen readers work as expected. */
export const picks = (name, type, options, on) => `<div class="picks">${options.map(([v, l]) => `<label><input type="${type}" name="${name}" value="${v}" id="${name}-${v}" ${[on].flat().includes(v) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;

export const PRICE_SOURCE = {
  da: `Middle price in Metro Manila public markets, Dec 14–27, 2026. ${link('https://www.da.gov.ph/price-monitoring/', 'Department of Agriculture')}, cleaned by ${link('https://github.com/OrcaDS/tawad', 'tawad')}.`,
  dti: `Suggested retail price, May 11, 2026. ${link('https://dtiwebfiles.s3.ap-southeast-1.amazonaws.com/e-Presyo/SRP+Basic+Necessities+and+Prime+Commodities/2026/BNPC+SRP+BULLETIN.11+MAY+2026.0010.PSU+%5BCLEAN+A3-final%5D.pdf', 'Department of Trade and Industry')}.`,
};
