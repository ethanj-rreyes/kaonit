// Draws a person's plate from the real portion, so the picture is the data.
import { plateShares } from '../domain/portions.js';

const LOOK = {
  veg: { name: 'Vegetables', base: '#3f8f3a', bits: ['#5fb04c', '#2f7430', '#8cc455'], w: 9, h: 4.5 },
  protein: { name: 'Protein', base: '#b5682f', bits: ['#cf8646', '#95501f', '#e0a262'], w: 7, h: 5.5 },
  carb: { name: 'Carbs', base: '#efe6cf', bits: ['#ffffff', '#fbf5e3', '#ddd0ae'], w: 3.6, h: 1.6 },
};
const at = (a, r) => [100 + r * Math.cos(a), 100 + r * Math.sin(a)];

function sector(part, from, to) {
  const look = LOOK[part], R = 70;
  const [x0, y0] = at(from, R), [x1, y1] = at(to, R);
  const large = to - from > Math.PI ? 1 : 0;
  let bits = '';
  const density = part === 'carb' ? 6 : 11;
  for (let r = 14; r < 66; r += density) {
    const n = Math.max(1, Math.floor(((to - from) * r) / (density * 1.25)));
    for (let i = 0; i < n; i++) {
      const a = from + ((i + 0.5) / n) * (to - from), [x, y] = at(a, r);
      const k = (i * 7 + Math.round(r) * 3) % 3;
      bits += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${look.w * (0.8 + k * 0.12)}" ry="${look.h}" fill="${look.bits[k]}" transform="rotate(${(i * 53 + r * 11) % 180} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    }
  }
  return `<path d="M100 100L${x0} ${y0}A${R} ${R} 0 ${large} 1 ${x1} ${y1}Z" fill="${look.base}"/>${bits}`;
}

export function plate(items, title) {
  const s = plateShares(items);
  const gap = 0.05;
  let a = Math.PI / 2;
  const parts = ['veg', 'protein', 'carb'].filter((p) => s[p] > 0.01);
  const body = parts.map((p) => { const from = a; a += s[p] * 2 * Math.PI; return sector(p, from + gap, a - gap); }).join('');
  const label = parts.map((p) => `${LOOK[p].name} ${Math.round(s[p] * 100)}%`);
  return `<svg class="plate" viewBox="0 0 200 206" role="img" aria-label="${title}: ${label.join(', ')}">
    <ellipse cx="103" cy="110" rx="94" ry="94" fill="#06281a" opacity=".35"/>
    <circle cx="100" cy="100" r="94" fill="#fdfdfb" stroke="#c9d3c6"/><circle cx="100" cy="100" r="76" fill="#eceee9"/><circle cx="100" cy="100" r="74" fill="#f8f9f6"/>${body}
    <path d="M22 62A90 90 0 0 1 78 12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>
    <p class="shares">${label.map((l) => `<span>${l}</span>`).join(' ')}</p>`;
}
