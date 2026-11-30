import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseFoodJsonFields, analyzePlate } from '../src/lib/ayurveda';
import type { FoodItem, FoodRow, IncompatibleRuleRow } from '../src/types';

function makeFood(overrides: Partial<FoodItem> & { id: number; name: string; slug: string }): FoodItem {
  return {
    hindi_name: overrides.name,
    category: 'sabzi',
    default_unit: '1 katori',
    serving_grams: 150,
    calories_kcal: 100,
    protein_g: 3,
    carbs_g: 15,
    fat_g: 2,
    fiber_g: 2,
    virya: 'neutral',
    virya_intensity: 1,
    vata_effect: 0,
    pitta_effect: 0,
    kapha_effect: 0,
    anupana_tip: 'Sip warm cumin water after the meal.',
    best_time: 'anytime',
    avoid_at_night: 0,
    aliases: [],
    rasa: ['sweet'],
    guna: ['light'],
    food_tags: [],
    ...overrides
  };
}

const PHULKA_ROTI = makeFood({
  id: 1,
  name: 'Whole Wheat Phulka Roti',
  hindi_name: 'फुल्का रोटी',
  slug: 'phulka-roti',
  category: 'roti_bread',
  default_unit: '1 roti',
  serving_grams: 35,
  calories_kcal: 85,
  protein_g: 3.0,
  carbs_g: 17.5,
  fat_g: 0.5,
  fiber_g: 2.3,
  virya: 'neutral',
  virya_intensity: 1,
  anupana_tip: 'Apply a few drops of A2 cow ghee to balance Vata and dryness.',
  food_tags: ['wheat', 'grain', 'salty_savory']
});

const MOONG_DAL = makeFood({
  id: 2,
  name: 'Yellow Moong Dal',
  hindi_name: 'पीली मूंग दाल',
  slug: 'yellow-moong-dal',
  category: 'dal_legume',
  default_unit: '1 katori',
  serving_grams: 150,
  calories_kcal: 120,
  protein_g: 7.5,
  carbs_g: 18.0,
  fat_g: 2.2,
  fiber_g: 3.6,
  virya: 'sheeta',
  virya_intensity: 1,
  vata_effect: 0,
  pitta_effect: -1,
  kapha_effect: -1,
  anupana_tip: 'Tempered with cumin, ghee, and hing; suitable for all three doshas.',
  food_tags: ['dal', 'lentil', 'tridoshic', 'salty_savory']
});

const ALOO_PARATHA = makeFood({
  id: 3,
  name: 'Aloo Paratha',
  hindi_name: 'आलू पराठा',
  slug: 'aloo-paratha',
  category: 'roti_bread',
  default_unit: '1 paratha',
  serving_grams: 110,
  calories_kcal: 240,
  protein_g: 5.0,
  carbs_g: 34.0,
  fat_g: 9.5,
  fiber_g: 3.8,
  virya: 'ushna',
  virya_intensity: 1,
  vata_effect: -1,
  pitta_effect: 1,
  kapha_effect: 1,
  anupana_tip: 'Incorporate ajwain and anardana in the stuffing to prevent gas.',
  best_time: 'morning',
  food_tags: ['wheat', 'potato', 'heavy', 'salty_savory']
});

const DAL_MAKHANI = makeFood({
  id: 4,
  name: 'Dal Makhani',
  hindi_name: 'दाल मखनी',
  slug: 'dal-makhani',
  category: 'dal_legume',
  default_unit: '1 katori',
  serving_grams: 160,
  calories_kcal: 260,
  protein_g: 9.5,
  carbs_g: 24.0,
  fat_g: 14.5,
  fiber_g: 5.2,
  virya: 'ushna',
  virya_intensity: 1,
  vata_effect: -1,
  pitta_effect: 1,
  kapha_effect: 2,
  anupana_tip: 'Add crushed green cardamom and ginger juliennes to counter rich butter heaviness.',
  best_time: 'afternoon',
  food_tags: ['heavy', 'cream', 'dairy', 'salty_savory']
});

const PLAIN_CURD = makeFood({
  id: 5,
  name: 'Plain Curd (Dahi)',
  hindi_name: 'ताजा दही',
  slug: 'plain-curd',
  category: 'dairy_drink',
  default_unit: '1 katori',
  serving_grams: 150,
  calories_kcal: 95,
  protein_g: 4.8,
  carbs_g: 6.5,
  fat_g: 5.5,
  fiber_g: 0,
  virya: 'ushna',
  virya_intensity: 1,
  vata_effect: -1,
  pitta_effect: 1,
  kapha_effect: 2,
  anupana_tip: 'Add roasted jeera powder and rock salt; avoid consuming after sunset.',
  best_time: 'afternoon',
  avoid_at_night: 1,
  food_tags: ['curd', 'dairy', 'dairy_milk_curd']
});

const WARM_MILK = makeFood({
  id: 6,
  name: 'Warm Milk with Cardamom',
  hindi_name: 'गुनगुना दूध (इलायची)',
  slug: 'warm-milk-cardamom',
  category: 'dairy_drink',
  default_unit: '1 glass',
  serving_grams: 200,
  calories_kcal: 135,
  protein_g: 6.5,
  carbs_g: 9.8,
  fat_g: 7.2,
  fiber_g: 0,
  virya: 'sheeta',
  virya_intensity: 1,
  vata_effect: -1,
  pitta_effect: -1,
  kapha_effect: 1,
  anupana_tip: 'Boil with crushed cardamom and nutmeg.',
  best_time: 'evening',
  food_tags: ['milk', 'dairy', 'dairy_milk_curd', 'cooling']
});

const KIWI = makeFood({
  id: 7,
  name: 'Kiwi',
  hindi_name: 'कीवी',
  slug: 'kiwi',
  category: 'fruit',
  default_unit: '1 whole fruit',
  serving_grams: 75,
  calories_kcal: 44,
  protein_g: 0.8,
  carbs_g: 10.5,
  fat_g: 0.4,
  fiber_g: 2.1,
  virya: 'ushna',
  virya_intensity: 1,
  vata_effect: -1,
  pitta_effect: 1,
  kapha_effect: 1,
  anupana_tip: 'Eat independently mid-morning; never pair sour kiwi with dairy milk.',
  best_time: 'morning',
  avoid_at_night: 1,
  food_tags: ['sour_fruit', 'fruit', 'vitamin_c']
});

const COCONUT_WATER = makeFood({
  id: 8,
  name: 'Tender Coconut Water',
  hindi_name: 'नारियल पानी',
  slug: 'tender-coconut-water',
  category: 'dairy_drink',
  default_unit: '1 coconut (250ml)',
  serving_grams: 250,
  calories_kcal: 48,
  protein_g: 1.5,
  carbs_g: 9.5,
  fat_g: 0.5,
  fiber_g: 1.1,
  virya: 'sheeta',
  virya_intensity: 3,
  vata_effect: 0,
  pitta_effect: -2,
  kapha_effect: 0,
  anupana_tip: 'Superb Pitta pacifier; instant natural electrolyte balance.',
  best_time: 'morning',
  food_tags: ['coconut', 'cooling', 'hydration', 'beverage']
});

const BAJRA_ROTI = makeFood({
  id: 9,
  name: 'Bajra Roti',
  hindi_name: 'बाजरा रोटी',
  slug: 'bajra-roti',
  category: 'roti_bread',
  default_unit: '1 roti',
  serving_grams: 50,
  calories_kcal: 135,
  protein_g: 3.8,
  carbs_g: 25.0,
  fat_g: 2.1,
  fiber_g: 4.2,
  virya: 'ushna',
  virya_intensity: 2,
  vata_effect: 0,
  pitta_effect: 1,
  kapha_effect: -1,
  anupana_tip: 'Consume with a dollop of white butter or jaggery.',
  food_tags: ['millet', 'gluten_free', 'salty_savory']
});

const MASALA_CHAI = makeFood({
  id: 10,
  name: 'Masala Chai',
  hindi_name: 'मसाला चाय',
  slug: 'masala-chai',
  category: 'dairy_drink',
  default_unit: '1 cup',
  serving_grams: 120,
  calories_kcal: 85,
  protein_g: 2.5,
  carbs_g: 12.0,
  fat_g: 3.0,
  fiber_g: 0,
  virya: 'ushna',
  virya_intensity: 2,
  vata_effect: -1,
  pitta_effect: 2,
  kapha_effect: -1,
  anupana_tip: 'Infused with ginger, cardamom, and clove; restrict if acidity is high.',
  best_time: 'morning',
  food_tags: ['tea', 'spicy', 'heating']
});

const VIRUDDHA_RULES: IncompatibleRuleRow[] = [
  {
    id: 1,
    rule_code: 'VIRUDDHA_MILK_CITRUS',
    tag_a: 'milk',
    tag_b: 'sour_fruit',
    severity: 'warning',
    title: 'Milk with Sour / Citrus Fruits',
    explanation: 'Combining sour acidic fruits with milk causes milk proteins to curdle in the stomach.',
    remedy: 'Drink milk separately at least 2 hours before or after consuming citrus fruits.'
  },
  {
    id: 2,
    rule_code: 'VIRUDDHA_CURD_NIGHT',
    tag_a: 'curd',
    tag_b: 'night_meal',
    severity: 'warning',
    title: 'Curd (Dahi) at Dinner / Night',
    explanation: 'Curd consumed at night when Kapha naturally peaks fosters congestion and sluggish metabolism.',
    remedy: 'Swap nighttime curd with light cumin buttermilk (Chaas) or warm turmeric milk.'
  }
];

describe('Ayurvedic Nutrition & Dravyaguna Engine', () => {
  it('parseFoodJsonFields decodes arrays and handles malformed JSON gracefully', () => {
    const row: FoodRow = {
      id: 99,
      name: 'Sample Dish',
      hindi_name: 'नमूना',
      slug: 'sample-dish',
      aliases_json: '["sample","dish"]',
      category: 'sabzi',
      default_unit: '1 katori',
      serving_grams: 120,
      calories_kcal: 110,
      protein_g: 4,
      carbs_g: 14,
      fat_g: 3,
      fiber_g: 2,
      virya: 'neutral',
      virya_intensity: 1,
      rasa_json: '["sweet","pungent"]',
      guna_json: 'not-valid-json',
      vata_effect: 0,
      pitta_effect: 0,
      kapha_effect: 0,
      anupana_tip: 'Warm water',
      best_time: 'anytime',
      avoid_at_night: 0,
      food_tags_json: '{"not":"array"}'
    };

    const parsed = parseFoodJsonFields(row);
    assert.deepEqual(parsed.aliases, ['sample', 'dish']);
    assert.deepEqual(parsed.rasa, ['sweet', 'pungent']);
    assert.deepEqual(parsed.guna, []);
    assert.deepEqual(parsed.food_tags, []);
  });

  it('scales calories and macros accurately with 0.5-step fractional portions', () => {
    const result = analyzePlate(
      [
        { food: MOONG_DAL, quantity: 1.5 },
        { food: PHULKA_ROTI, quantity: 2 },
        { food: KIWI, quantity: 0 }
      ],
      VIRUDDHA_RULES,
      { cookingStyle: 'home', mealTime: 'afternoon' }
    );

    // Dal (x1.5): 180 kcal, 11.25g P, 27g C, 3.3g F, 5.4g fiber
    // Roti (x2): 170 kcal, 6g P, 35g C, 1.0g F, 4.6g fiber
    assert.equal(result.total_calories, 350);
    assert.equal(result.total_protein_g, 17.3);
    assert.equal(result.total_carbs_g, 62);
    assert.equal(result.total_fat_g, 4.3);
    assert.equal(result.total_fiber_g, 10);
    assert.equal(result.items_breakdown.length, 2);
    assert.equal(result.items_breakdown[0].quantity, 1.5);
    assert.equal(result.items_breakdown[1].quantity, 2);
  });

  it('applies restaurant_ghee multipliers for calories, fat, Virya, and Kapha/Pitta load', () => {
    const items = [
      { food: ALOO_PARATHA, quantity: 2 },
      { food: DAL_MAKHANI, quantity: 1 }
    ];

    const home = analyzePlate(items, VIRUDDHA_RULES, { cookingStyle: 'home', mealTime: 'afternoon' });
    const restaurant = analyzePlate(items, VIRUDDHA_RULES, { cookingStyle: 'restaurant_ghee', mealTime: 'afternoon' });

    // Home: 2*240 + 260 = 740 kcal; fat: 2*9.5 + 14.5 = 33.5g
    // Restaurant (both rich dishes): 1.25x kcal = 925 kcal; fat: +6g per unit (3 units -> +18g) = 51.5g
    assert.equal(home.total_calories, 740);
    assert.equal(restaurant.total_calories, 925);
    assert.equal(home.total_fat_g, 33.5);
    assert.equal(restaurant.total_fat_g, 51.5);
    assert.equal(restaurant.net_virya_score, home.net_virya_score + 0.5);
    assert.equal(restaurant.dosha_impact.kapha.delta, home.dosha_impact.kapha.delta + 1);
    assert.equal(restaurant.dosha_impact.pitta.delta, home.dosha_impact.pitta.delta + 1);
  });

  it('classifies net Virya accurately across Ushna, Sheeta, and Balanced meals', () => {
    const stronglyHeating = analyzePlate(
      [
        { food: BAJRA_ROTI, quantity: 2 },
        { food: MASALA_CHAI, quantity: 1 }
      ],
      [],
      { cookingStyle: 'home', mealTime: 'morning' }
    );
    assert.equal(stronglyHeating.net_virya_score, 6);
    assert.equal(stronglyHeating.virya_classification, 'Strongly Ushna (Heating)');

    const mildlyHeating = analyzePlate([{ food: ALOO_PARATHA, quantity: 1 }], [], {
      cookingStyle: 'home',
      mealTime: 'morning'
    });
    assert.equal(mildlyHeating.net_virya_score, 1);
    assert.equal(mildlyHeating.virya_classification, 'Mildly Ushna (Warming)');

    const cooling = analyzePlate(
      [
        { food: COCONUT_WATER, quantity: 1 },
        { food: MOONG_DAL, quantity: 1 }
      ],
      [],
      { cookingStyle: 'home', mealTime: 'afternoon' }
    );
    assert.equal(cooling.net_virya_score, -4);
    assert.equal(cooling.virya_classification, 'Sheeta (Cooling)');

    const balanced = analyzePlate([{ food: PHULKA_ROTI, quantity: 2 }], [], {
      cookingStyle: 'home',
      mealTime: 'afternoon'
    });
    assert.equal(balanced.net_virya_score, 0);
    assert.equal(balanced.virya_classification, 'Balanced');
  });

  it('enforces Viruddha Ahara rules accurately without false positives', () => {
    // 1. Curd logged at dinner -> triggers VIRUDDHA_CURD_NIGHT
    const curdNight = analyzePlate([{ food: PLAIN_CURD, quantity: 1 }], VIRUDDHA_RULES, {
      cookingStyle: 'home',
      mealTime: 'dinner'
    });
    assert.equal(curdNight.viruddha_alerts.length, 1);
    assert.equal(curdNight.viruddha_alerts[0].rule_code, 'VIRUDDHA_CURD_NIGHT');
    assert.equal(curdNight.viruddha_alerts[0].severity, 'warning');
    assert.ok(curdNight.viruddha_alerts[0].triggered_by.includes('Plain Curd (Dahi)'));

    // 2. Curd logged at lunch -> no night warning
    const curdLunch = analyzePlate([{ food: PLAIN_CURD, quantity: 1 }], VIRUDDHA_RULES, {
      cookingStyle: 'home',
      mealTime: 'afternoon'
    });
    assert.equal(curdLunch.viruddha_alerts.length, 0);

    // 3. Milk + sour fruit (Kiwi) -> triggers VIRUDDHA_MILK_CITRUS
    const milkKiwi = analyzePlate(
      [
        { food: WARM_MILK, quantity: 1 },
        { food: KIWI, quantity: 1 }
      ],
      VIRUDDHA_RULES,
      { cookingStyle: 'home', mealTime: 'morning' }
    );
    assert.equal(milkKiwi.viruddha_alerts.length, 1);
    assert.equal(milkKiwi.viruddha_alerts[0].rule_code, 'VIRUDDHA_MILK_CITRUS');
    assert.ok(milkKiwi.viruddha_alerts[0].triggered_by.includes('Warm Milk with Cardamom'));
    assert.ok(milkKiwi.viruddha_alerts[0].triggered_by.includes('Kiwi'));

    // 4. Compatible home thali -> zero Viruddha alerts
    const homeThali = analyzePlate(
      [
        { food: PHULKA_ROTI, quantity: 2 },
        { food: MOONG_DAL, quantity: 1 }
      ],
      VIRUDDHA_RULES,
      { cookingStyle: 'home', mealTime: 'afternoon' }
    );
    assert.equal(homeThali.viruddha_alerts.length, 0);
  });

  it('assembles Anupana kitchen remedies from rule remedies, food tips, and default fallback', () => {
    const withAlert = analyzePlate(
      [
        { food: WARM_MILK, quantity: 1 },
        { food: KIWI, quantity: 1 }
      ],
      VIRUDDHA_RULES,
      { cookingStyle: 'home', mealTime: 'morning' }
    );
    assert.ok(withAlert.anupana_remedies.length >= 2 && withAlert.anupana_remedies.length <= 3);
    assert.equal(withAlert.anupana_remedies[0], VIRUDDHA_RULES[0].remedy);

    const noTipsFood = makeFood({ id: 50, name: 'Plain Rice', slug: 'plain-rice', anupana_tip: '   ' });
    const fallbackResult = analyzePlate([{ food: noTipsFood, quantity: 1 }], [], {
      cookingStyle: 'home',
      mealTime: 'afternoon'
    });
    assert.equal(fallbackResult.anupana_remedies.length, 1);
    assert.match(fallbackResult.anupana_remedies[0], /cumin and fennel/i);
  });

  it('personalizes alignment score and insight differently for Pitta vs Kapha Prakriti', () => {
    // 2 Bajra Roti (Pitta +1, Kapha -1 each) + 1 Masala Chai (Pitta +2, Kapha -1)
    // Net: Pitta +4, Kapha -3, Virya +6
    const heatingItems = [
      { food: BAJRA_ROTI, quantity: 2 },
      { food: MASALA_CHAI, quantity: 1 }
    ];

    const forPitta = analyzePlate(heatingItems, VIRUDDHA_RULES, {
      cookingStyle: 'home',
      mealTime: 'morning',
      userPrakriti: { primary: 'pitta' }
    });
    const forKapha = analyzePlate(heatingItems, VIRUDDHA_RULES, {
      cookingStyle: 'home',
      mealTime: 'morning',
      userPrakriti: { primary: 'kapha' }
    });

    assert.equal(forPitta.personal_alignment_score, 65);
    assert.equal(forKapha.personal_alignment_score, 95);
    assert.ok(forPitta.personal_alignment_score! < forKapha.personal_alignment_score!);
    assert.match(forPitta.personal_insight || '', /Pitta/i);
    assert.match(forKapha.personal_insight || '', /Kapha/i);
  });
});
