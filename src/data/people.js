// Fictional accounts for the demo.
export const blank = { name: '', age: '18', goal: 'none', allergies: [], avoid: [], condition: 'none', triggers: [], medicine: '', carbsOk: false, time: 60, kitchen: ['stove'], budget: 1000, store: 'ref' };
const person = (id, p) => ({ ...blank, id, ...p });

export const PEOPLE = [
  person('trisha', { name: 'Trisha', goal: 'protein', time: 45, budget: 1200 }),
  person('marco', { name: 'Marco', goal: 'veg', condition: 'diabetes', medicine: 'no', time: 60, budget: 1500 }),
  person('paolo', { name: 'Paolo', age: '13', allergies: ['egg'], time: 30, budget: 500 }),
];
export const TABLES = [
  { code: 'KOI-482', members: ['trisha', 'marco'], requests: [], basket: {}, meals: {}, got: [] },
  { code: 'KOI-731', members: ['paolo'], requests: [], basket: {}, meals: {}, got: [] },
];

// The sample grocer's own prices are made up. Anything it hasn't priced shows the official price.
export const GROCER = {
  id: 'grocer', name: 'Kanto Grocer', sample: true,
  prices: { malunggay: 18, kangkong: 20, tofu: 24, gata: 38, sampalok: 22, chicken: 112, breast: 105, sitaw: 30, pasta: 98, couscous: 145, tortilla: 120, kidney: 46, blackbeans: 52, tomcan: 48, zucchini: 85, mushroom: 95, mixveg: 110, salmon: 265, mozzarella: 165 },
  out: ['broccoli'], deals: { tinola: 20 }, extra: [],
};

// Made-up meals from the past few days: [person, recipe, days ago].
export const EATEN = [['marco', 'padobo', 1], ['marco', 'tinola', 2], ['marco', 'giniling', 4], ['marco', 'chili', 5], ['trisha', 'giniling', 1], ['trisha', 'ratatouille', 3], ['trisha', 'paksiw', 4], ['paolo', 'tinola', 1], ['paolo', 'redbeans', 3]];
