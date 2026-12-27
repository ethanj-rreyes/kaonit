// Original home-style recipes. Grams are per serving, edible portion.
// rice: 'side' is portioned per person; 'cooked-in' cannot be separated from the dish.
const r = (id, name, minutes, tools, items, steps, rice = 'side') => ({ id, name, minutes, tools, items, steps, rice });

export const RECIPES = [
  r('tinola', 'Chicken tinola', 35, ['stove'],
    { chicken: 110, sayote: 120, malunggay: 25, sibuyas: 20, luya: 8, bawang: 4, oil: 5, patis: 8 },
    ['Sauté ginger, garlic and onion.', 'Add chicken, patis and water. Simmer until cooked through.', 'Add sayote, then the leaves at the end.']),
  r('torta', 'Tortang talong', 25, ['stove'],
    { egg: 100, talong: 150, kamatis: 50, sibuyas: 20, oil: 10 },
    ['Grill or steam the talong, then peel and flatten.', 'Dip in beaten egg and cook until set.', 'Serve with chopped tomato and onion.']),
  r('tilapia', 'Rice-cooker ginger tilapia', 30, ['rice cooker'],
    { tilapia: 120, pechay: 120, karot: 40, sibuyas: 15, luya: 6, toyo: 8 },
    ['Layer pechay, carrots and fish in the steamer tray.', 'Top with ginger, onion and toyo.', 'Steam above the rice until the fish flakes.']),
  r('tokwa', 'Tokwa and pechay stir-fry', 15, ['stove'],
    { tofu: 130, pechay: 120, karot: 40, sibuyas: 20, bawang: 4, toyo: 10, oil: 5 },
    ['Brown the tokwa in a little oil.', 'Add garlic, onion and carrots.', 'Toss in pechay and toyo until just wilted.']),
  r('monggo', 'Ginisang monggo', 45, ['stove'],
    { monggo: 120, malunggay: 30, ampalaya: 40, kamatis: 40, sibuyas: 25, bawang: 4, oil: 5, patis: 8 },
    ['Boil monggo until soft.', 'Sauté garlic, onion and tomato, then add to the pot.', 'Stir in ampalaya and leaves before serving.']),
  r('pinakbet', 'Pinakbet with pork', 30, ['stove'],
    { pork: 90, ampalaya: 50, talong: 60, okra: 40, sitaw: 40, kamatis: 30, sibuyas: 15, bawang: 4, oil: 5, patis: 8 },
    ['Brown the pork with garlic and onion.', 'Add tomato and patis.', 'Add the vegetables, cover and cook until tender.']),
  r('bangus', 'Pan-grilled bangus with talong salad', 35, ['stove'],
    { bangus: 120, talong: 100, kamatis: 60, sibuyas: 25, suka: 10 },
    ['Pan-grill the bangus until cooked through.', 'Grill, peel and chop the talong.', 'Toss with tomato, onion and suka.']),
  r('adobo', 'Chicken adobo with pechay', 40, ['stove'],
    { chicken: 110, pechay: 120, toyo: 12, suka: 12, bawang: 6, oil: 5 },
    ['Simmer chicken with toyo, suka and garlic.', 'Reduce the sauce.', 'Steam the pechay and serve alongside.']),
  r('sinigang', 'Sinigang na bangus', 30, ['stove'],
    { bangus: 120, kangkong: 60, labanos: 60, kamatis: 60, sitaw: 30, sibuyas: 20, sampalok: 15, patis: 8 },
    ['Boil tomato, onion and tamarind.', 'Add labanos and sitaw, then the fish.', 'Add kangkong and patis at the end.']),
  r('ampalaya', 'Ampalaya with egg', 20, ['stove'],
    { egg: 100, ampalaya: 120, kamatis: 40, sibuyas: 20, bawang: 4, oil: 5 },
    ['Sauté garlic, onion and tomato.', 'Add ampalaya and cook until tender.', 'Stir in beaten egg until set.']),
  r('kalabasa', 'Ginataang kalabasa at sitaw', 30, ['stove'],
    { tofu: 80, kalabasa: 150, sitaw: 80, gata: 60, sibuyas: 20, bawang: 4, patis: 8 },
    ['Sauté garlic and onion, then add gata.', 'Simmer kalabasa until nearly soft.', 'Add sitaw and tokwa.']),
  r('arroz', 'Arroz caldo', 40, ['stove', 'rice cooker'],
    { chicken: 90, rice: 200, egg: 50, sibuyas: 20, luya: 10, bawang: 6, oil: 5, patis: 8 },
    ['Sauté ginger, garlic and onion with chicken.', 'Add rice and water and simmer until thick.', 'Top with boiled egg.'], 'cooked-in'),
];

// What can stand in for what. Only foods with the same role on the plate.
export const SUBSTITUTES = {
  malunggay: ['pechay', 'kangkong'], pechay: ['kangkong', 'repolyo'], kangkong: ['pechay', 'malunggay'],
  sayote: ['repolyo', 'labanos'], repolyo: ['pechay', 'sayote'], labanos: ['sayote', 'repolyo'],
  ampalaya: ['okra', 'talong'], talong: ['okra', 'sayote'], okra: ['sitaw', 'talong'], sitaw: ['okra', 'karot'], karot: ['sayote', 'repolyo'],
  chicken: ['tofu', 'tilapia', 'breast'], breast: ['chicken', 'tofu'], pork: ['chicken', 'tofu'],
  bangus: ['tilapia', 'tofu'], tilapia: ['bangus', 'tofu'], tofu: ['egg', 'chicken'], egg: ['tofu'],
};
