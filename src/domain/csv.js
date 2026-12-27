// Reads a store's price list: name,size,price,aisle,in stock. Known names update a price, new names add a product.
import { AISLES, ITEMS } from '../data/items.js';

const key = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** Splits one line, keeping commas inside quotes. */
export function cells(line) {
  return [...line.matchAll(/("([^"]|"")*"|[^,]*)(,|$)/g)].slice(0, -1).concat(line.endsWith(',') ? [['', '']] : [])
    .map((m) => m[1].trim().replace(/^"|"$/g, '').replaceAll('""', '"').trim());
}
export function parsePrices(csv, extra = []) {
  const prices = {}, out = [], added = [], errors = [];
  const known = new Map([...ITEMS, ...extra].flatMap((i) => [[key(`${i.name} ${i.size}`), i], [key(i.name), i]]).reverse());
  csv.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((line, n) => {
    if (!line.trim() || (n === 0 && /^"?(name|product)/i.test(line))) return;
    const [name = '', size = '', price = '', aisle = '', stock = 'yes'] = cells(line);
    const pesos = Number(price.replace(/[₱\s]/g, ''));
    if (!name) return errors.push(`Line ${n + 1}: add a product name`);
    if (!(pesos > 0)) return errors.push(`Line ${n + 1}: “${name}” needs a price above zero`);
    const match = known.get(key(`${name} ${size}`)) ?? (size ? null : known.get(key(name)));
    const id = match?.id ?? `x-${key(`${name} ${size}`).replaceAll(' ', '-')}`;
    if (!match) {
      const g = size.match(/^(\d+(?:\.\d+)?)\s*(g|ml)$/i);
      added.push({ id, name, size: size || '1 pack', price: pesos, per: g ? (pesos / g[1]) * 100 : 0, unit: g ? `100 ${g[2].toLowerCase()}` : '', aisle: AISLES.find((a) => key(a) === key(aisle)) ?? 'Canned', type: 'New products' });
    } else prices[id] = pesos;
    if (/^(no|false|0|out)$/i.test(stock)) out.push(id);
  });
  return { prices, out, added, errors, count: Object.keys(prices).length + added.length };
}
