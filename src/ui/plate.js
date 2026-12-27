// Draws each person's plate from the real portion and lines the numbers up underneath.
import { followsPlateMethod, plateShares, portionFor } from '../domain/portions.js';
import { nutritionOf } from '../domain/nutrition.js';
import { esc } from './dom.js';

const PARTS = [['veg', 'Vegetables'], ['protein', 'Protein foods'], ['carb', 'Carb foods']];
const pct = (x) => `${Math.round(x * 100)}%`;
const point = (turn, r) => { const a = (turn + 0.25) * 2 * Math.PI; return `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`; };

export function plate(items, name) {
  const s = plateShares(items);
  let turn = 0;
  const sectors = PARTS.filter(([p]) => s[p] > 0.001).map(([p]) => {
    const from = turn; turn += s[p];
    return `<path class="p-${p}" d="M50 50L${point(from, 36)}A36 36 0 ${s[p] > 0.5 ? 1 : 0} 1 ${point(turn, 36)}Z"/>`;
  }).join('');
  const label = PARTS.map(([p, l]) => `${l} ${pct(s[p])}`).join(', ');
  return `<svg class="plate" viewBox="0 0 100 100" role="img" aria-label="${esc(name)}'s plate: ${label}"><circle class="rim" cx="50" cy="50" r="47"/>${sectors}</svg>`;
}

/** Plates side by side, one column per person. `checkFor` adds the plate method result for one person who shared their diabetes. */
export function comparePlates(recipe, people, checkFor = null) {
  const cols = people.map((m) => { const items = portionFor(recipe, m); return { m, items, s: plateShares(items), n: nutritionOf(items) }; });
  const row = (label, cell, key = '') => `<tr><th scope="row">${key ? `<i class="key p-${key}"></i>` : ''}${label}</th>${cols.map((c) => `<td>${cell(c)}</td>`).join('')}</tr>`;
  const check = ({ m, items }) => (m.id === checkFor ? (followsPlateMethod(items) ? 'Fits' : 'Does not fit') : '–');
  return `<div class="x-scroll"><table class="compare"><thead><tr><td></td>${cols.map((c) => `<th scope="col">${plate(c.items, c.m.name)}${esc(c.m.name)}</th>`).join('')}</tr></thead><tbody>
    ${PARTS.map(([p, l]) => row(l, (c) => pct(c.s[p]), p)).join('')}
    ${row('Energy', (c) => `${Math.round(c.n.kcal)} kcal`)}${row('Protein', (c) => `${Math.round(c.n.protein)} g`)}${row('Carbs', (c) => `${Math.round(c.n.carbs)} g`)}${row('Sodium', (c) => `${Math.round(c.n.sodium)} mg`)}
    ${checkFor ? row('Plate method', check) : ''}</tbody></table></div>`;
}
