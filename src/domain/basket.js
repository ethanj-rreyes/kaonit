// A table's shared basket, priced at one store.
import { find } from './catalog.js';

export function bill(table, items, deals = {}) {
  const lines = Object.entries(table.basket).map(([id, l]) => {
    const item = find(items, id);
    return { id, item, qty: l.qty, by: l.by, got: table.got.includes(id), cost: item.out ? 0 : (item.price || 0) * l.qty, state: item.out ? 'out' : item.price ? 'ok' : 'unpriced' };
  });
  const subtotal = lines.reduce((s, l) => s + l.cost, 0);
  const off = Math.min(subtotal, Object.keys(table.meals).reduce((s, id) => s + (deals[id] ?? 0), 0));
  return { lines, subtotal, off, total: subtotal - off, gaps: lines.filter((l) => l.state !== 'ok').length };
}
/** What stores see: how many packs of each item are in baskets, never whose. */
export function demand(tables) {
  const sum = {};
  for (const t of tables) for (const [id, l] of Object.entries(t.basket)) sum[id] = (sum[id] ?? 0) + l.qty;
  return Object.entries(sum).map(([id, qty]) => ({ id, qty })).sort((a, b) => b.qty - a.qty);
}
