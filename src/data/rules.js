// Health rules. Every rule names the page it comes from: no source, no rule.
export const SOURCES = {
  cdcPlan: { name: 'CDC, Diabetes Meal Planning', url: 'https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html' },
  cdcLow: { name: 'CDC, Treatment of Low Blood Sugar', url: 'https://www.cdc.gov/diabetes/treatment/treatment-low-blood-sugar-hypoglycemia.html' },
  niddkGerd: { name: 'NIDDK, Eating, Diet & Nutrition for GERD', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/eating-diet-nutrition' },
  niddkIbs: { name: 'NIDDK, Eating, Diet & Nutrition for IBS', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/irritable-bowel-syndrome/eating-diet-nutrition' },
  usda: { name: 'USDA nutrient database, SR28', url: 'https://fdc.nal.usda.gov/' },
};

// mode: 'none' | 'plan' (the app may portion or filter meals) | 'refer' (a dietitian plans, the app does not)
export const CONDITIONS = {
  none: { label: 'None', mode: 'none' },
  diabetes: {
    label: 'Diabetes', mode: 'plan', source: 'cdcPlan',
    rule: 'Plate method: half non-starchy vegetables, a quarter lean protein, a quarter carb foods.',
  },
  gerd: {
    label: 'Acid reflux (GERD)', mode: 'plan', source: 'niddkGerd',
    rule: 'Some foods trigger symptoms in some people, so meals with the triggers you pick are left out.',
  },
  lowsugar: {
    label: 'Low blood sugar', mode: 'refer', source: 'cdcLow',
    rule: 'If your blood sugar is low now: have 15 grams of carbs, wait 15 minutes, then check again. Repeat if it is still below 70 mg/dL.',
  },
  ibs: {
    label: 'Irritable bowel (IBS)', mode: 'refer', source: 'niddkIbs',
    rule: 'Different diet changes help different people, so a dietitian should plan this with you.',
  },
  other: {
    label: 'Pregnancy, kidney disease, or more than one condition', mode: 'refer', source: null,
    rule: 'These need a plan made by a professional, so the app does not make one.',
  },
};

// Reflux triggers named by NIDDK that can occur in our recipes.
export const TRIGGERS = {
  acidic: { label: 'Acidic foods (tomato, tamarind, vinegar)', foods: ['kamatis', 'sampalok', 'suka'] },
  fatty: { label: 'High-fat foods (coconut milk)', foods: ['gata'] },
};
