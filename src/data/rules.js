// Health rules. Every rule names the page it comes from: no source, no rule.
export const SOURCES = {
  plate: { name: 'DOST-FNRI, Pinggang Pinoy', url: 'https://stii.dost.gov.ph/2081-survey-says-rice-not-meat-is-filipinos-top-protein-source' },
  bp: { name: 'Philippine Hypertension Guidelines, 2020', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8678709/' },
  gerd: { name: 'National Nutrition Council, Food and GERD', url: 'https://nnc.gov.ph/mindanao-region/what-are-the-foods-to-avoid-with-gastroesophageal-reflux-disease-gerd/' },
  groups: { name: 'DOH health survey, 2023', url: 'https://www.idinsight.org/wp-content/uploads/2025/01/DOH-HPLS-Nutrition-Diet-Policy-Brief.pdf' },
  fel: { name: 'DOST-FNRI, Food Exchange Lists', url: 'https://philjournalsci.dost.gov.ph/wp-content/uploads/2025/07/updating_the_Phil_food_exchanges_lists_.pdf' },
  adime: { name: 'National Nutrition Council, Nutrition Care Process', url: 'https://www.nnc.gov.ph/regional-offices/mindanao/region-ix-zamboanga-peninsula/7624-know-more-about-nutrition-care-process' },
  salt: { name: 'WHO limit, shared by DOST-PCHRD', url: 'https://www.healthresearch.ph/index.php/regional-news/253-who-issues-new-guidance-on-dietary-salt-and-potassium' },
  cdcLow: { name: 'CDC, Treatment of Low Blood Sugar', url: 'https://www.cdc.gov/diabetes/treatment/treatment-low-blood-sugar-hypoglycemia.html' }, // no Philippine page found with these steps
  philfct: { name: 'DOST-FNRI, Philippine Food Composition Tables', url: 'https://i.fnri.dost.gov.ph/fct/library' },
  usda: { name: 'USDA Standard Reference 28', url: 'https://fdc.nal.usda.gov/' },
};

// mode: none | plan (the app compares meals with the rule) | refer (a professional plans, the app doesn't)
export const CONDITIONS = {
  none: { label: 'None', mode: 'none' },
  diabetes: { label: 'Diabetes', mode: 'plan', source: 'plate' },
  bp: { label: 'High blood pressure', mode: 'plan', source: 'bp' },
  gerd: { label: 'Acid reflux', mode: 'plan', source: 'gerd' },
  lowsugar: { label: 'Low blood sugar', mode: 'refer', source: 'cdcLow', say: 'If your blood sugar is low now, have 15 grams of carbs, wait 15 minutes and check again. Repeat if it is still below 70 mg/dL.' },
  ibs: { label: 'Irritable bowel', mode: 'refer', source: null, say: 'Different changes help different people, so it’s best to plan this with a dietitian.' },
  other: { label: 'Pregnancy, kidney disease or several conditions', mode: 'refer', source: null, say: 'Food for this needs a plan from your doctor or dietitian.' },
};

export const PLATE = { veg: 0.5, carb: 0.25 }; // Pinggang Pinoy: half vegetables and fruit, a quarter rice, a quarter protein
export const SODIUM_DAY = 1500;                // mg, for people with high blood pressure
export const SODIUM_ALL = 2000;                // mg, for adults in general

// `named` triggers are on the National Nutrition Council's list. The rest are only ever a person's own choice.
export const TRIGGERS = {
  tomato: { label: 'Tomato', named: true, foods: ['kamatis', 'tomcan'] },
  fried: { label: 'Fried, high-fat food', named: true },
  spicy: { label: 'Spicy food', named: true },
  vinegar: { label: 'Vinegar', foods: ['suka'] },
  tamarind: { label: 'Tamarind', foods: ['sampalok'] },
  gata: { label: 'Coconut milk', foods: ['gata'] },
};

/** The seven groups in the National Guidelines for Filipinos, as the DOH survey counts them. */
export const GROUPS = { fruit: 'Fruit', veg: 'Vegetables', meat: 'Meat and fish', egg: 'Eggs', beans: 'Beans', milk: 'Milk', carb: 'Carbs' };

export const RICE_EXCHANGE = 23; // grams of carbs in one rice exchange, about half a cup of cooked rice (FNRI Food Exchange Lists, 4th edition)
