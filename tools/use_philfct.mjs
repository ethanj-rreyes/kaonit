// Puts Philippine Food Composition Tables (DOST-FNRI PhilFCT) values into src/data/foods.js.
// Usage: node tools/use_philfct.mjs path/to/fct-fnri-api/data/foods          writes the file
//        node tools/use_philfct.mjs path/to/fct-fnri-api/data/foods --check  only compares
// Data: https://github.com/nedpals/fct-fnri-api, a copy of https://i.fnri.dost.gov.ph/fct/library
import fs from 'node:fs';
import path from 'node:path';
import * as now from '../src/data/foods.js';

const dir = process.argv[2], check = process.argv.includes('--check');
// Raw, as sold. Foods missing here aren't in PhilFCT as sold, so they keep their USDA record.
const RAW = { chicken: 'F107', breast: 'F093', drumstick: 'F102', pigue: 'F165', porkliver: 'F174', pork: 'F161', bangus: 'G074', tilapia: 'G145', egg: 'H003', tofu: 'C064', monggo: 'C027', sayote: 'D050', malunggay: 'D094', pechay: 'D160', pechayb: 'D054', repolyo: 'D035', kangkong: 'D242', ampalaya: 'D018', talong: 'D073', okra: 'D139', sitaw: 'D232', kamatis: 'D257', sibuyas: 'D141', labanos: 'D183', karot: 'D039', kalabasa: 'D225', rice: 'A019', bawang: 'D084', luya: 'D304', sampalok: 'E094', gata: 'K002', potato: 'B007', bpgreen: 'D170', bpred: 'D172', bagbeans: 'D206', cauliflower: 'D045', cucumber: 'D069', kamote: 'B013', sugar: 'M042', celery: 'D047', mushroom: 'D133', greenpapaya: 'D154', calamansi: 'E023', avocado: 'E004', banana: 'E011', papaya: 'E069', mango: 'E051', watermelon: 'E064', pineapple: 'E073', apple: 'E002' };
// In people's own recipes these are weighed cooked, or are pantry items with a brand label in the shop.
const OWN = { monggo: 'C028', rice: 'A020', patis: 'N011', toyo: 'N023', suka: 'N027' };
const KEYS = [/^energy/, /^protein_g$/, /^carbohydrate_total/, /^sugars_total/, /^fiber_total/, /^total_fat/, /^sodium/];

const record = (code) => {
  const f = JSON.parse(fs.readFileSync(path.join(dir, `${code}.json`)));
  return { name: f.name, url: f.report_url, n: KEYS.map((k) => [...f.nutrients, ...(f.measurements ?? [])].find((x) => k.test(x.key))?.value ?? null) };
};
const RECORDS = structuredClone(now.RECORDS), SALE = { ...now.SALE }, FOODS = structuredClone(now.FOODS);
for (const [id, code] of Object.entries(RAW)) { RECORDS[code] = record(code); SALE[id] = code; if (FOODS[id]) Object.assign(FOODS[id], { u: code, n: RECORDS[code].n }); }
for (const [id, code] of Object.entries(OWN)) Object.assign(FOODS[id], { u: code, n: record(code).n });
const used = new Set(Object.values(SALE));
for (const code of Object.keys(RECORDS)) if (!used.has(code)) delete RECORDS[code];
const RICE = record('A020').n.map((v) => Math.round(v * 158) / 100);
const text = `// Nutrition per 100 g: kcal, protein, carbs, sugars, fiber, fat (g), sodium (mg). Null means not listed.
// Codes like D160 are DOST-FNRI Philippine Food Composition Tables (written by tools/use_philfct.mjs).
// Codes like 11090 are USDA Standard Reference 28, only for foods the Philippine tables don't have.
// FOODS: what recipes use. p is the plate part, u the record. SALE: the record for each item as sold.
export const FOODS = {\n${Object.entries(FOODS).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}\n};
export const SALE = ${JSON.stringify(SALE)};
export const RECORDS = {\n${Object.entries(RECORDS).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n')}\n};
/** One cup of cooked rice, 158 g, PhilFCT record A020. */
export const RICE = ${JSON.stringify(RICE)};
`;
const same = JSON.stringify([FOODS, SALE, RECORDS, RICE]) === JSON.stringify([now.FOODS, now.SALE, now.RECORDS, now.RICE]);
if (check) { console.log(same ? 'Philippine values match' : 'Values differ from PhilFCT'); process.exitCode = same ? 0 : 1; } else fs.writeFileSync(new URL('../src/data/foods.js', import.meta.url), text);
