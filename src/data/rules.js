// Health rules. Every rule names the page it comes from: no source, no rule.
export const SOURCES = {
  cdc: { name: 'CDC, Diabetes Meal Planning', url: 'https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html' },
  cdcLow: { name: 'CDC, Treatment of Low Blood Sugar', url: 'https://www.cdc.gov/diabetes/treatment/treatment-low-blood-sugar-hypoglycemia.html' },
  gerd: { name: 'NIDDK, Eating for GERD', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/eating-diet-nutrition' },
  ibs: { name: 'NIDDK, Eating for IBS', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/irritable-bowel-syndrome/eating-diet-nutrition' },
  dash: { name: 'NHLBI, DASH Eating Plan', url: 'https://www.nhlbi.nih.gov/education/dash-eating-plan' },
  usda: { name: 'USDA Standard Reference 28', url: 'https://fdc.nal.usda.gov/' },
};

// mode: none | plan (the app compares meals with the rule) | refer (a professional plans, the app doesn't)
export const CONDITIONS = {
  none: { label: 'None', mode: 'none' },
  diabetes: { label: 'Diabetes', mode: 'plan', source: 'cdc' },
  bp: { label: 'High blood pressure', mode: 'plan', source: 'dash' },
  gerd: { label: 'Acid reflux', mode: 'plan', source: 'gerd' },
  lowsugar: { label: 'Low blood sugar', mode: 'refer', source: 'cdcLow', say: 'If your blood sugar is low now, have 15 grams of carbs, wait 15 minutes and check again. Repeat if it is still below 70 mg/dL.' },
  ibs: { label: 'Irritable bowel', mode: 'refer', source: 'ibs', say: 'Different changes help different people, so it’s best to plan this with a dietitian.' },
  other: { label: 'Pregnancy, kidney disease or several conditions', mode: 'refer', source: null, say: 'Food for this needs a plan from your doctor or dietitian.' },
};

export const PLATE = { veg: 0.5, carb: 0.25 }; // CDC plate method
export const SODIUM_DAY = 2300;                // mg, DASH

// `named` triggers are on NIDDK's list. The rest are only ever a person's own choice.
export const TRIGGERS = {
  tomato: { label: 'Tomato', named: true, foods: ['kamatis', 'tomcan'] },
  fried: { label: 'Fried, high-fat food', named: true },
  spicy: { label: 'Spicy food', named: true },
  vinegar: { label: 'Vinegar', foods: ['suka'] },
  tamarind: { label: 'Tamarind', foods: ['sampalok'] },
  gata: { label: 'Coconut milk', foods: ['gata'] },
};
