// Small helpers shared by the screens. All names and imported text go through esc().
import { FOODS } from '../data/foods.js';
import { SOURCES } from '../data/rules.js';

const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => MAP[c]);
export const peso = (n) => `₱${Math.round(n).toLocaleString('en-PH')}`;
export const food = (id) => FOODS[id].label;
export const grams = (g) => (g >= 1000 ? `${(g / 1000).toFixed(1)} kg` : `${Math.round(g)} g`);
export const sourceLink = (id) => (id ? ` <a class="src" href="${SOURCES[id].url}" target="_blank" rel="noopener">${esc(SOURCES[id].name)}</a>` : '');

export const chip = (act, args, on, label) =>
  `<button type="button" class="chip" aria-pressed="${on}" data-act="${act}" data-args="${esc(JSON.stringify(args))}">${esc(label)}</button>`;
export const button = (act, args, label, cls = '') =>
  `<button type="button" class="btn ${cls}" data-act="${act}" data-args="${esc(JSON.stringify(args))}">${esc(label)}</button>`;
export const select = (id, act, args, options, value) =>
  `<select id="${id}" data-change="${act}" data-args="${esc(JSON.stringify(args))}">${options.map(([v, l]) => `<option value="${esc(v)}"${v === value ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
export const reasonList = (list) => `<ul class="why">${list.map((r) => `<li>${esc(r.text)}${sourceLink(r.source)}</li>`).join('')}</ul>`;
