// Prices, pack sizes, nutrition and sorting for anything in the shop. Pure functions.
import { SALE, RECORDS } from '../data/foods.js';
import { ITEMS, ITEM, allergensOf } from '../data/items.js';
import { LABEL } from '../data/labels.js';

/** The shop as one store sells it. `ref` is the official price list. */
export function shelf(store) {
  if (!store) return ITEMS;
  const own = ITEMS.map((i) => {
    const price = store.prices[i.id];
    const out = store.out.includes(i.id);
    if (!price) return { ...i, out };
    return { ...i, price, per: i.per ? i.per * (price / i.price) : 0, out, own: true };
  });
  return [...own, ...store.extra.map((x) => ({ ...x, own: true, out: store.out.includes(x.id) }))];
}
export const find = (items, id) => items.find((i) => i.id === id) ?? ITEM[id];

/** Grams (or ml) in one pack, or 0 when the size isn't a weight, such as a bundle. */
export function packGrams(i) {
  const size = i.size.match(/^(\d+) (g|ml)$/);
  if (size) return Number(size[1]);
  if (!i.per) return 0;
  const amount = i.price / i.per;
  if (i.unit === 'piece') return amount * 50; // USDA: one large egg, edible part
  return amount * (/100/.test(i.unit) ? 100 : 1000);
}
export function per100(i) {
  if (!i.per || i.unit === 'piece') return null;
  return /100/.test(i.unit) ? i.per : i.per / 10;
}
/** [kcal, protein, carbs, sugars, fiber, fat, sodium mg] per 100 g or ml. Nulls aren't listed. */
export function nutrition(id) {
  const label = LABEL[id];
  if (label) return label.n.map((v) => (v == null ? null : (v * 100) / label.g));
  return SALE[id] ? RECORDS[SALE[id]].n : null;
}
export const similar = (items, i) => items.filter((x) => x.type === i.type && /100/.test(x.unit ?? ''));
export const isBestPrice = (items, i) => {
  const group = similar(items, i);
  return /100/.test(i.unit ?? '') && group.length > 1 && i.per === Math.min(...group.map((x) => x.per));
};

const value = (n, sign = 1) => (i) => { const v = nutrition(i.id)?.[n]; return v == null ? null : v * sign; };
export const SORTS = {
  '': { label: 'By type' },
  low: { label: 'Lowest price', by: (i) => i.price || null },
  high: { label: 'Highest price', by: (i) => (i.price ? -i.price : null) },
  unit: { label: 'Lowest per 100 g', by: per100 },
  protein: { label: 'Most protein', by: value(1, -1) },
  fiber: { label: 'Most fiber', by: value(4, -1) },
  sodium: { label: 'Least sodium', by: value(6) },
};
/** Items without the sorted figure always go last. */
export function searchItems(items, { q = '', aisle = 'All', sort = '', max = '' } = {}) {
  const text = q.trim().toLowerCase();
  const list = items.filter((i) => (text ? `${i.name} ${i.type}`.toLowerCase().includes(text) : aisle === 'All' || i.aisle === aisle) && (!max || (i.price && i.price < Number(max))));
  const by = SORTS[sort]?.by;
  if (!by) return list;
  return [...list].sort((a, b) => {
    const x = by(a), y = by(b);
    if (x == null || y == null) return (x == null) - (y == null);
    return x - y || a.name.localeCompare(b.name);
  });
}
export const clashes = (id, person) => allergensOf(id).filter((a) => person.allergies.includes(a));
