# Kasalo

Healthy meals a household can afford, with the reason shown.

Eating healthy takes many steps: research, finding a recipe, matching it to a store, and checking the price. Kasalo does that homework. It weighs **nutrition, health conditions, lifestyle and budget**, turns a recipe into a store basket, and lets anyone ask a dietitian for a second opinion. *Kasalo* is a working name (change it in `src/config.js`).

Built for the E-Konsulta Christmas Hackathon 2026.

## Try it

```
python3 -m http.server 8000
```

Open http://localhost:8000. There is nothing to install or build. To host it, turn on GitHub Pages for the `main` branch.

It opens in a phone frame. "Wide view" in the header switches to the desktop layout.

**Demo story**
1. **Household:** Trisha and Marco share one budget. Same tinola, two portions. Switch "Viewing as" to Marco to see his private, sourced reason.
2. **Basket:** malunggay is out of stock. Swap it for something that still suits both, or add it by hand.
3. **Ask, optional:** if Marco wants a second opinion, he sends a question with his plan attached. The dietitian replies and can suggest swaps, which Marco tries or skips. Shopping never waits for this.
4. **Store:** see which wanted items are missing, set a bundle, paste a catalog.

"Reset the demo" in the footer restores the start.

## How a meal is chosen

Allergies come first, then health conditions, then time and equipment, then goals. Budget and swaps are worked out on what is left, so saving money never relaxes a health rule.

| Condition | What the app does | Source |
|---|---|---|
| Diabetes | Portions meals to the plate method and shows carbs | [CDC](https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html) |
| Acid reflux | Leaves out the triggers the person picks | [NIDDK](https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/eating-diet-nutrition) |
| Low blood sugar | No meal plan. Shows CDC's steps for a low, and refers | [CDC](https://www.cdc.gov/diabetes/treatment/treatment-low-blood-sugar-hypoglycemia.html) |
| Irritable bowel | No meal plan, refers | [NIDDK](https://www.niddk.nih.gov/health-information/digestive-diseases/irritable-bowel-syndrome/eating-diet-nutrition) |
| Pregnancy, kidney disease, several conditions | No meal plan, refers | App policy |

Rules are fixed data in `src/data/rules.js`. No AI writes health advice, and a test fails if the app applies a rule with no source.

## What is real and what is simulated

- **Real:** nutrition values (USDA SR28, public domain) and the health rules above.
- **Simulated:** people, stores, prices, stock, and every dietitian reply. No real dietitian has reviewed these meals.
- Three roles run in one browser. There are no accounts, server or live syncing.

## Known limits

- The plate method describes space on a plate. The app estimates it by weight.
- USDA values are for US samples. Philippine values (DOST-FNRI PhilFCT) should replace them for real use.
- A few foods have no published fiber value, so the app says "at least".
- Asking a dietitian shares only the asker's health details. Housemates cannot see each other's condition, but they can see portion sizes, which may hint at one.
- This supports care from a doctor or dietitian. It does not diagnose, treat or replace it.

## Code

```
src/data/     foods, rules, recipes, sample stores
src/domain/   portions, recommendations, basket, catalog import (pure functions)
src/state/    actions that return new state, and browser saving
src/ui/       screens that turn state into HTML
tests/        unit and privacy tests, plus a browser run of the demo
tools/        rebuilds the nutrition data from USDA files
```

Run `npm test` (Node 20 or newer, no packages needed). GitHub Actions runs it on every push.

## Prior work and tools

The idea grew out of SAPAT, an earlier nutrition-planning project by the author. No SAPAT code or data is used here: this app was written during the hackathon.

Tools: HTML, CSS, JavaScript, Python (data extraction), Node's test runner, Playwright, and Claude (AI assistant) for research, code and tests.

Code is under the [MIT License](LICENSE). USDA data is in the public domain. Icons are from [Lucide](https://lucide.dev) (ISC License). The Instrument Sans font loads from Google Fonts under its own license.
