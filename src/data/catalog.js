// Sample stores. The stores are fictional and the prices are made up for the demo.
const item = (food, name, pack, price, stock = true) => ({ id: food, food, name, pack, price, stock });

export const STORES = [
  {
    id: 'sunrise', name: 'Sunrise Grocer', kind: 'Supermarket',
    items: [
      item('chicken', 'Chicken thigh, skinless', 500, 128), item('breast', 'Chicken breast fillet', 500, 145),
      item('pork', 'Pork loin, lean', 500, 195), item('bangus', 'Bangus, cleaned', 500, 135), item('tilapia', 'Tilapia fillet', 400, 118),
      item('egg', 'Eggs, half dozen', 330, 57), item('tofu', 'Tokwa', 300, 38), item('monggo', 'Monggo, dry', 250, 36),
      item('sayote', 'Sayote', 500, 32), item('malunggay', 'Malunggay', 100, 18, false), item('pechay', 'Pechay', 250, 24),
      item('kangkong', 'Kangkong', 250, 18), item('ampalaya', 'Ampalaya', 250, 34), item('talong', 'Talong', 500, 52),
      item('okra', 'Okra', 250, 28), item('sitaw', 'Sitaw', 250, 27), item('kamatis', 'Kamatis', 250, 24),
      item('sibuyas', 'Red onion', 250, 34), item('labanos', 'Labanos', 300, 26), item('repolyo', 'Repolyo', 500, 42),
      item('karot', 'Carrots', 250, 26), item('kalabasa', 'Kalabasa', 500, 30), item('rice', 'White rice', 1000, 48),
      item('bawang', 'Garlic', 100, 16), item('luya', 'Ginger', 100, 14), item('oil', 'Canola oil', 250, 68),
      item('patis', 'Patis', 150, 22), item('toyo', 'Toyo', 200, 16), item('suka', 'Suka', 200, 12),
      item('sampalok', 'Sampalok', 200, 30), item('gata', 'Coconut milk', 200, 42),
    ],
  },
  {
    id: 'kanto', name: 'Kanto Express', kind: 'Convenience store',
    items: [
      item('chicken', 'Chicken thigh, skinless', 250, 74), item('tilapia', 'Frozen tilapia fillet', 200, 72),
      item('egg', 'Eggs, 4 pieces', 220, 44), item('tofu', 'Tokwa', 200, 32), item('malunggay', 'Malunggay', 50, 12),
      item('pechay', 'Pechay', 200, 28), item('sayote', 'Sayote', 300, 26), item('talong', 'Talong', 300, 39),
      item('kamatis', 'Kamatis', 200, 26), item('sibuyas', 'Onion', 150, 26), item('karot', 'Carrots', 200, 28),
      item('rice', 'White rice', 500, 32), item('bawang', 'Garlic', 50, 11), item('luya', 'Ginger', 50, 10),
      item('oil', 'Canola oil', 100, 34), item('patis', 'Patis', 100, 18), item('toyo', 'Toyo', 100, 11), item('suka', 'Suka', 100, 9),
    ],
  },
];
