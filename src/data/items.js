// What the shop sells. Rows are "id|name|size|price|amount|unit|aisle|type". An empty price means no official price was found.
// Fresh food, rice and oil: median of the daily Metro Manila average, Dec 14-27 2026, DA Bantay Presyo, cleaned by github.com/OrcaDS/tawad.
// Brands: DTI suggested retail prices, May 11 2026.
const ROWS = `pechay|Pechay|¼ kg|24.61|.25|kg|Vegetables|Leafy
malunggay|Malunggay|1 bundle||||Vegetables|Leafy
kangkong|Kangkong|1 bundle||||Vegetables|Leafy
repolyo|Cabbage|½ kg|38.48|.5|kg|Vegetables|Leafy
pechayb|Pechay Baguio|½ kg|41.91|.5|kg|Vegetables|Leafy
ampalaya|Ampalaya|¼ kg|23.71|.25|kg|Vegetables|Fresh
kalabasa|Kalabasa|½ kg|30.85|.5|kg|Vegetables|Fresh
kamatis|Kamatis|¼ kg|18.93|.25|kg|Vegetables|Fresh
karot|Carrots|¼ kg|29.76|.25|kg|Vegetables|Fresh
labanos|Labanos|¼ kg|22.66|.25|kg|Vegetables|Fresh
okra|Okra|¼ kg|24.85|.25|kg|Vegetables|Fresh
sayote|Sayote|½ kg|27.40|.5|kg|Vegetables|Fresh
sitaw|Sitaw|¼ kg|32.25|.25|kg|Vegetables|Fresh
talong|Talong|½ kg|45.12|.5|kg|Vegetables|Fresh
potato|Potato|¼ kg|34.19|.25|kg|Vegetables|Fresh
bpgreen|Bell pepper, green|¼ kg|54.35|.25|kg|Vegetables|Fresh
bpred|Bell pepper, red|¼ kg|48.45|.25|kg|Vegetables|Fresh
bagbeans|Baguio beans|¼ kg|29.90|.25|kg|Vegetables|Fresh
broccoli|Broccoli|¼ kg|55.25|.25|kg|Vegetables|Fresh
cauliflower|Cauliflower|½ kg|73.07|.5|kg|Vegetables|Fresh
cucumber|Pipino|½ kg|44.61|.5|kg|Vegetables|Fresh
kamote|Kamote, yellow|½ kg|43.59|.5|kg|Vegetables|Fresh
greenpapaya|Green papaya|½ kg|27.98|.5|kg|Vegetables|Fresh
calamansi|Calamansi|100 g|15.89|.1|kg|Vegetables|For cooking
celery|Celery|¼ kg|43.52|.25|kg|Vegetables|Fresh
zucchini|Zucchini|500 g||||Vegetables|Fresh
mushroom|Mushrooms|250 g||||Vegetables|Fresh
mixveg|Frozen mixed vegetables|500 g||||Vegetables|Frozen
banana|Banana, lakatan|½ kg|47.46|.5|kg|Fruit|Fruit
papaya|Papaya|½ kg|40.80|.5|kg|Fruit|Fruit
mango|Mango, carabao|½ kg|112.78|.5|kg|Fruit|Fruit
watermelon|Watermelon|1 kg|78.85|1|kg|Fruit|Fruit
pineapple|Pineapple|1 kg|144.13|1|kg|Fruit|Fruit
apple|Apple, Fuji|½ kg|72.49|.5|kg|Fruit|Fruit
avocado|Avocado|¼ kg|103.45|.25|kg|Fruit|Fruit
bawang|Garlic|100 g|15.05|.1|kg|Vegetables|For cooking
luya|Ginger|100 g|17.94|.1|kg|Vegetables|For cooking
sibuyas|Red onion|¼ kg|38.64|.25|kg|Vegetables|For cooking
chicken|Chicken thigh|½ kg|109.31|.5|kg|Meat and fish|Meat
breast|Chicken breast|½ kg|108.01|.5|kg|Meat and fish|Meat
drumstick|Chicken drumstick|½ kg|109.31|.5|kg|Meat and fish|Meat
pigue|Pork pigue|¼ kg|78.97|.25|kg|Meat and fish|Meat
porkliver|Pork liver|¼ kg|64.74|.25|kg|Meat and fish|Meat
pork|Pork loin|¼ kg|92.56|.25|kg|Meat and fish|Meat
bangus|Bangus|½ kg|120.46|.5|kg|Meat and fish|Fish
salmon|Salmon fillet|250 g||||Meat and fish|Fish
tilapia|Tilapia|½ kg|78.29|.5|kg|Meat and fish|Fish
egg|Eggs|6 pieces|49.02|6|piece|Meat and fish|Eggs, tokwa and beans
tofu|Tokwa|1 block||||Meat and fish|Eggs, tokwa and beans
monggo|Monggo|¼ kg|36.53|.25|kg|Meat and fish|Eggs, tokwa and beans
s1|Saba sardines|155 g|21.50|1.55|100 g|Canned|Sardines
s2|King Cup sardines|155 g|18|1.55|100 g|Canned|Sardines
s3|555 sardines, bonus pack|155 g|20.50|1.55|100 g|Canned|Sardines
s4|Mikado sardines|155 g|22.50|1.55|100 g|Canned|Sardines
c1|Argentina corned beef|175 g|41.75|1.75|100 g|Canned|Corned beef
c2|Argentina corned beef|150 g|36.75|1.5|100 g|Canned|Corned beef
c3|Star corned beef|150 g|34|1.5|100 g|Canned|Corned beef
c4|Bingo corned beef|150 g|23|1.5|100 g|Canned|Corned beef
kidney|Kidney beans|425 g||||Canned|Beans and tomatoes
blackbeans|Black beans|425 g||||Canned|Beans and tomatoes
tomcan|Canned tomatoes|400 g||||Canned|Beans and tomatoes
gata|Coconut milk|200 ml||||Canned|Coconut milk
rice|Rice, well-milled|1 kg|48.90|1|kg|Rice and bread|Rice
b1|Pinoy Tasty|450 g|44|4.5|100 g|Rice and bread|Bread
b2|Pinoy Pandesal|10 pieces, 250 g|27.25|2.5|100 g|Rice and bread|Bread
pasta|Whole-wheat pasta|500 g||||Rice and bread|Pasta and couscous
couscous|Couscous|250 g||||Rice and bread|Pasta and couscous
tortilla|Whole-wheat tortillas|300 g||||Rice and bread|Bread
n1|Ho-Mi noodles|55 g|9|.55|100 g|Rice and bread|Instant noodles
n2|Quick Chow noodles|55 g|7.75|.55|100 g|Rice and bread|Instant noodles
n3|Payless noodles|55 g|7.50|.55|100 g|Rice and bread|Instant noodles
mozzarella|Mozzarella|200 g||||Milk, cheese and drinks|Cheese
m1|Bear Brand powdered milk|135 g|50|1.35|100 g|Milk, cheese and drinks|Powdered milk
m2|Birch Tree full cream milk|150 g|70.75|1.5|100 g|Milk, cheese and drinks|Powdered milk
m3|Angel filled milk|370 ml|48|3.7|100 ml|Milk, cheese and drinks|Evaporated milk
k1|Nescafé Original|20 g|7.75|.2|100 g|Milk, cheese and drinks|Coffee
k2|San Mig Coffee Original|20 g|7.50|.2|100 g|Milk, cheese and drinks|Coffee
k3|Great Taste Original, twin pack|33 g|10|.33|100 g|Milk, cheese and drinks|Coffee
w1|Nature’s Spring water|1 liter|16.50|1|liter|Milk, cheese and drinks|Water
w2|Wilkins Pure water|1 liter|18|1|liter|Milk, cheese and drinks|Water
toyo|Datu Puti soy sauce|350 ml|21.25|3.5|100 ml|Sauces and oil|Soy sauce
t2|Silver Swan soy sauce|350 ml|22.25|3.5|100 ml|Sauces and oil|Soy sauce
suka|Datu Puti vinegar|350 ml|19.25|3.5|100 ml|Sauces and oil|Vinegar
patis|Datu Puti patis|350 ml|28.50|3.5|100 ml|Sauces and oil|Patis
p2|Silver Swan patis|350 ml|26|3.5|100 ml|Sauces and oil|Patis
sugar|Brown sugar|½ kg|36.25|.5|kg|Sauces and oil|Salt and sugar
salt|Iodized salt|¼ kg|11.15|.25|kg|Sauces and oil|Salt and sugar
sampalok|Sampalok|1 pack||||Sauces and oil|For souring
oil|Palm oil|1 liter|102.81|1|liter|Sauces and oil|Cooking oil`;

export const ITEMS = ROWS.split('\n').map((row) => {
  const [id, name, size, price, amount, unit, aisle, type] = row.split('|');
  return { id, name, size, price: Number(price), per: price && amount ? price / amount : 0, unit, aisle, type };
});
export const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const AISLES = [...new Set(ITEMS.map((i) => i.aisle))];
/** Things most kitchens already have, so recipes don't add them to the basket. */
export const STAPLES = ['bawang', 'oil', 'patis', 'toyo', 'suka', 'rice', 'sugar'];

const has = {
  fish: 'bangus tilapia salmon s1 s2 s3 s4 patis p2', egg: 'egg', soy: 'tofu toyo t2 c1 c2 c3 c4', milk: 'm1 m2 m3 mozzarella c1 c2 k1 k2 k3',
  wheat: 'toyo t2 b1 b2 pasta couscous tortilla n1 n2 n3',
};
export const ALLERGENS = { fish: 'Fish', shellfish: 'Shellfish', egg: 'Egg', milk: 'Milk', soy: 'Soy', wheat: 'Wheat', sesame: 'Sesame', peanut: 'Peanut' };
export const allergensOf = (id) => Object.keys(has).filter((a) => has[a].split(' ').includes(id));
