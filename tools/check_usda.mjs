// Checks every nutrition value in src/data/foods.js against the original USDA SR28 files.
// Usage: node tools/check_usda.mjs path/to/sr28asc   (download "SR28 ASCII" from the USDA Ag Data Commons)
import fs from 'node:fs';
import path from 'node:path';
import { FOODS, RICE, USDA } from '../src/data/foods.js';

const ORDER = { 208: 0, 203: 1, 205: 2, 269: 3, 291: 4, 204: 5, 307: 6 };
const real = {};
for (const line of fs.readFileSync(path.join(process.argv[2], 'NUT_DATA.txt'), 'latin1').split(/\r?\n/)) {
  const [food, nutrient, value] = line.replaceAll('~', '').split('^');
  if (nutrient in ORDER) (real[food] ??= Array(7).fill(null))[ORDER[nutrient]] = Number(value);
}
const OTHER = ['s2', 'b1']; // from DOST-FNRI and a product label, not USDA
let checked = 0, wrong = 0;
const compare = (name, record, values) => values.forEach((v, i) => { checked += 1; if (v !== real[record][i]) { wrong += 1; console.log(`${name}: ${v} should be ${real[record][i]}`); } });
for (const [record, x] of Object.entries(USDA)) compare(x.name, record, x.n);
for (const [id, f] of Object.entries(FOODS)) if (f.u && f.n && !OTHER.includes(id)) compare(id, f.u, f.n);
RICE.forEach((v, i) => { checked += 1; if (v != null && Math.abs(v - real['20445'][i] * 1.58) > 0.01) { wrong += 1; console.log('rice', i); } });
console.log(`${checked} values checked, ${wrong} wrong`);
process.exitCode = wrong ? 1 : 0;
