// Nutrition labels for packaged food. g is the serving the values belong to: kcal, protein, carbs, sugars, fiber, fat, sodium mg. null means not listed.
const OFF=c=>['Open Food Facts, copied from the pack by volunteers','https://world.openfoodfacts.org/product/'+c];
const PH={u:'100 g',g:100,n:[88,9.7,2.7,.3,.4,4.3,311],s:['DOST-FNRI Philippine food table, record G203','https://i.fnri.dost.gov.ph/fct/library/report/4183'],avg:'Philippine average for canned sardines in tomato sauce. This brand’s own label isn’t online yet.'};
export const LABEL={
s1:{u:'56 g',g:56,n:[45,6,2,0,0,2,340],s:OFF('0096785013212/saba-sardines-in-tomato-sauce')},s2:PH,s4:PH,
s3:{u:'56 g',g:56,n:[50,6,2,1,0,2,360],s:['USDA branded foods record 1560121','https://tools.myfooddata.com/nutrition-facts/1560121/wt1/1']},
c1:{u:'56 g',g:56,n:[90,6,5,0,1,5,260],s:OFF('0748485800011/corned-beef-argentina')},c2:{u:'56 g',g:56,n:[90,6,5,0,1,5,260],s:OFF('0748485800011/corned-beef-argentina')},
c3:{u:'50 g',g:50,n:[76,6,2,1,1,5,307],s:OFF('4808887011852/star-corned-beef')},
c4:{u:'65 g',g:65,n:[53,5,3,null,null,2.3,null],s:['MyNetDiary listing','https://www.mynetdiary.com/food/calories-in-corned-beef-by-bingo-gram-20158912-0.html']},
b1:{u:'50 g',g:50,n:[150,5,28,5,null,2,125],s:OFF('4804889060553/pinoy-tasty-bread-pinoy-tasty-liberty')},
b2:{u:'1 bun, 35 g',g:35,n:[113,4,22,5,1,1,122],s:['Menu With Nutrition listing','https://www.menuwithnutrition.com/grocery/gardenia/pandesal-413246/'],avg:'From Gardenia pandesal, a similar product. Pinoy Pandesal’s own label isn’t online yet.'},
n1:{u:'1 pack, 55 g',g:55,n:[231,6,35,2,2,8,1750],s:['Carb Manager listing','https://www.carbmanager.com/food-detail/md:1a6dcfbce018a09aa686c8c5b140b956/ho-mi-instant-mami-the-good-chicken-garlic-flavor-noodless']},
n2:{u:'100 g',g:100,n:[454,12.7,60,1.8,0,18.1,2563],s:OFF('4804888889018/quiickchow-instant-mami-chicken-quickchow')},
n3:{u:'1 pack, 55 g',g:55,n:[240,6,null,4,1,9,1760],s:OFF('4800016553332/payless-instant-mami-beef'),note:'The listed carbs figure is more than the pack weighs, so it’s left out.'},
m1:{u:'33 g',g:33,n:[153,5,18.5,8.6,0,6.6,90],s:OFF('4800361432917/bear-brand-fortified-powdered-milk-drink-nestle')},
m2:{u:'26 g',g:26,n:[129,7,11,null,1,7,66],s:['Eat This Much listing','https://www.eatthismuch.com/calories/full-cream-milk-4224305']},
m3:{u:'125 ml',g:125,n:[186,10,14,9,null,10,238],s:OFF('0748485400617/angel-evaporated-milk-angels')},
k1:{u:'100 g',g:100,n:[440,1.35,70,48.5,1.7,17,620],s:OFF('4800361415347')},
k2:{u:'1 sachet, 20 g',g:20,n:[90,1,17,13,0,2,20],s:['USDA branded foods record 959645','https://www.nutritionvalue.org/San_mig%2C_original_super_coffee_by_SAN_MIG_959645_nutritional_value.html']},
k3:{u:'1 pack, 33 g',g:33,n:[150,1,29,20,0,3,40],s:OFF('4800016021169/twin-pack-original-coffee-mix-great-taste')},
toyo:{u:'10 ml',g:10,n:[0,0,0,0,null,0,600],s:OFF('4801668500286/soy-sauce-datu-puti')},t2:{u:'100 ml',g:100,n:[40,10,0,0,0,0,6933],s:OFF('4800344001420/soy-sauce-silver-swan')},
suka:{u:'15 ml',g:15,n:[0,0,0,0,0,0,0],s:OFF('4801668601914/cane-vinegar-datu-puti')},
patis:{u:'15 ml',g:15,n:[0,0,0,null,null,0,1580],s:['Eat This Much listing','https://www.eatthismuch.com/calories/patis-flavor-2246591']},p2:{u:'15 ml',g:15,n:[null,0,1,null,null,null,1580],s:OFF('4800344009419/patis-fish-sauce-silver-swan')}};
