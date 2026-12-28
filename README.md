# KaOnIt

**Healthy eating you can count on.** The name joins *kaon* (eat) and "count on it".

Eating better takes too many steps: find a recipe that suits you, check if it's okay for your health, match it to what a store sells, add up the cost and make it work for the people you eat with. Then do it again tomorrow. KaOnIt turns "eat healthier" into a real meal, a priced basket and a reason you can check.

It weighs your health, allergies, cooking time, kitchen (stove or oven) and weekly budget. You pick a meal, see how your plate compares with published guidance, fix it in one tap, and shop for exactly what it needs. If you want a second opinion, you can ask a dietitian and choose what they see.

Built by one person for the E-Konsulta Christmas Hackathon 2026.

## Try it

```
python3 -m http.server 8000
```

Open http://localhost:8000. Nothing to install or build. To host it, turn on GitHub Pages for the `main` branch.

| Start with | Try |
|---|---|
| **Plan meals, Marco** | Open Tinolang manok. Add the suggested pechay and watch the plate change. Add the ingredients, then open Basket. |
| **Marco, Plan my week** | Get 3, 5 or 7 meals in one tap, swap any you don't like, and add them all to the basket. |
| **Marco, You tab** | See what he has been eating: his average plate and nutrients over the last 7 days. |
| **Plan meals, Trisha** | She shares Marco's basket but can't see his condition. |
| **Plan meals, Paolo** | He is under 18, so calories are hidden and a guardian has to know before he asks a dietitian. |
| **Create your profile** | Six short steps. Use friend code `KOI-482` to ask to join Marco and Trisha. |
| **Give nutrition advice** | Answer a question you sent as Marco. |
| **Sell groceries** | Change a price, upload a CSV, see what people need. |

"Reset the demo" in the You tab starts over.

## How it decides

Allergies come first, then foods you avoid, then your reflux triggers, then your condition, then goals.

| Condition | What the app does | Source |
|---|---|---|
| Diabetes | Compares the plate with half vegetables and fruit, a quarter rice, a quarter protein, and offers a fix | [DOST-FNRI, Pinggang Pinoy](https://stii.dost.gov.ph/2081-survey-says-rice-not-meat-is-filipinos-top-protein-source) |
| High blood pressure | Only suggests meals that list their salt, against 1,500 mg of sodium a day | [2020 Philippine hypertension guidelines](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8678709/) |
| Acid reflux | Leaves out the triggers you pick | [National Nutrition Council](https://nnc.gov.ph/mindanao-region/what-are-the-foods-to-avoid-with-gastroesophageal-reflux-disease-gerd/) |
| Low blood sugar, irritable bowel, pregnancy, kidney disease, several conditions | No meal picks. Points to a professional | Low blood sugar first aid is from the [CDC](https://www.cdc.gov/diabetes/treatment/treatment-low-blood-sugar-hypoglycemia.html). We found no Philippine page with the same steps |

**Plan my week** starts from the same order, then adds variety and keeps the whole basket inside the table's weekly budget at the chosen shop. It leaves out meals a tablemate can't eat, without saying who or why. It then adds an affordable item for any of the [seven food groups](https://www.idinsight.org/wp-content/uploads/2025/01/DOH-HPLS-Nutrition-Diet-Policy-Brief.pdf) the week is missing. Philippine recipes get a head start. It is a set of rules, not AI (`src/domain/plan.js`).

**What you've been eating** averages the meals someone marks as eaten. It covers logged meals only, not a whole day of food. Each nutrient is averaged over the recipes that list it.

### Care steps

Dietitians use the [Nutrition Care Process](https://www.nnc.gov.ph/regional-offices/mindanao/region-ix-zamboanga-peninsula/7624-know-more-about-nutrition-care-process) (assessment, diagnosis, intervention, monitoring and evaluation). KaOnIt is laid out around it, but isn't a substitute for it (`src/domain/care.js`).

| Step | In the app | Left to a dietitian |
|---|---|---|
| Assessment | Condition, medicine, allergies, budget and a food log | Labs, body measurements, full history |
| Diagnosis | "What stands out" compares the week with the guides. It isn't a diagnosis | Names the nutrition problem and its cause |
| Intervention | Plans meals toward those goals | Sets personal calorie and carb targets |
| Monitoring and evaluation | Compares meals since the plan with the week before, and asks how it's going | Reviews results and changes the plan |

For someone with diabetes who takes medicine, or isn't sure, rice stays at one cup until they say their doctor agreed.

Carbs are also shown as rice exchanges (23 g each) from the [FNRI Food Exchange Lists](https://philjournalsci.dost.gov.ph/wp-content/uploads/2025/07/updating_the_Phil_food_exchanges_lists_.pdf). The app doesn't use the lists to build full diet plans.

The rules are fixed data in `src/data/rules.js`. No AI writes health advice, and a test fails if a rule has no source.

## Where the data comes from

| Data | Source |
|---|---|
| 12 Filipino recipes and their nutrition | [DOST-FNRI](https://ddb.gov.ph/wp-content/uploads/2023/01/healthy_recipes_for_PWUDs-min.pdf). The booklet was written for people recovering from drug use |
| 13 recipes from other cuisines | [U.S. NIH, Deliciously Healthy Dinners](https://healthyeating.nhlbi.nih.gov/pdfs/dinners_cookbook_508-compliant.pdf) |
| Fresh food, rice and oil prices | Department of Agriculture Bantay Presyo, Metro Manila, Dec 14–27, 2026, cleaned by [tawad](https://github.com/OrcaDS/tawad). Not an official DA product |
| Brand prices | DTI suggested retail prices, May 11, 2026 |
| Nutrition of fresh food | [DOST-FNRI Philippine Food Composition Tables](https://i.fnri.dost.gov.ph/fct/library), through [fct-fnri-api](https://github.com/nedpals/fct-fnri-api). `tools/use_philfct.mjs` writes and checks the values. USDA Standard Reference 28 fills in the few foods they don't list, such as broccoli and salmon |
| Nutrition of packaged food | Product labels, mostly from [Open Food Facts](https://world.openfoodfacts.org) (ODbL) and USDA branded foods. Each product links to its own |

Cooking steps are shortened in our own words, and every recipe links to the original.

## What is simulated

- People, the meals they've already eaten, the grocer, its prices and the dietitian. No real dietitian has reviewed these meals.
- Accounts, friend codes and messages live in one browser. There is no server, password or live syncing.

## Known limits

- The plate method describes space on a plate. The app estimates it by weight.
- Fresh food, rice and oil prices are for Metro Manila only. Brand prices are national suggested prices. The app does not ask where you live.
- Items with no official price say so and are left out of totals.
- Pinggang Pinoy also appears with a third rice and a sixth protein. The app uses the quarter-and-quarter version for diabetes.
- DOST-FNRI recipes don't list sodium or fiber, so the app says that instead of guessing.
- Open Food Facts is filled in by volunteers and can be out of date. Check the pack.
- The app supports care from a doctor or dietitian. It doesn't diagnose or treat.

## Code

```
src/data/     foods, items, labels, recipes, rules, sample people
src/domain/   catalog, meals, fit, plan, diary, care, basket, csv (pure functions)
src/state/    actions that return new state, and browser saving
src/ui/       screens that turn state into HTML
tests/        unit tests, plus a browser walk-through of the demo
```

`npm test` runs the unit tests (Node 20 or newer, no packages). GitHub Actions runs them on every push.

## Prior work and tools

The idea grew out of SAPAT, an earlier nutrition-planning project by the author. No SAPAT code or data is used. All code here was written during the hackathon.

Tools: HTML, CSS, JavaScript, Node's test runner, Playwright, and Claude (AI assistant) for research, code and tests.

Code is under the [MIT License](LICENSE). Reddit Sans is under the SIL Open Font License (`fonts/LICENSE`). Recipes, prices and labels belong to their sources.
