// Reads a store's catalog pasted or uploaded as CSV: food,name,pack grams,price,in stock
import { FOODS } from '../data/foods.js';

const simple = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').trim();
const LOOKUP = new Map(Object.entries(FOODS).flatMap(([id, f]) => [[id, id], [simple(f.label), id]]));

export function matchFood(text) {
  return LOOKUP.get(simple(text)) ?? null;
}

export function parseCatalog(csv) {
  const items = [], errors = [];
  csv.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim() || (i === 0 && /^food\s*,/i.test(line))) return;
    const [rawFood = '', name = '', pack, price, stock = 'yes'] = line.split(',').map((x) => x.trim());
    const food = matchFood(rawFood);
    const grams = Number(pack), pesos = Number(price);
    if (!food) return errors.push(`Line ${i + 1}: "${rawFood}" is not a food we have nutrition data for`);
    if (!(grams > 0) || !(pesos > 0)) return errors.push(`Line ${i + 1}: pack grams and price must be above zero`);
    items.push({ id: `${food}-csv${i + 1}`, food, name: name || FOODS[food].label, pack: grams, price: pesos, stock: !/^(no|false|0)$/i.test(stock) });
  });
  return { items, errors };
}

/** New rows replace the store's rows for the same food and leave the rest alone. */
export function mergeCatalog(current, incoming) {
  const foods = new Set(incoming.map((i) => i.food));
  return [...current.filter((i) => !foods.has(i.food)), ...incoming];
}
