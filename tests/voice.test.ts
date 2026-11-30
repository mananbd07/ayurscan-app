import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseVoiceTranscript } from '../src/lib/voice';
import type { Env, FoodRow } from '../src/types';

function makeFoodRow(overrides: Partial<FoodRow> & { id: number; name: string; slug: string }): FoodRow {
  return {
    hindi_name: overrides.name,
    aliases_json: '[]',
    category: 'roti_bread',
    default_unit: '1 serving',
    serving_grams: 100,
    calories_kcal: 150,
    protein_g: 4,
    carbs_g: 22,
    fat_g: 4,
    fiber_g: 2,
    virya: 'neutral',
    virya_intensity: 1,
    rasa_json: '["sweet"]',
    guna_json: '["light"]',
    vata_effect: 0,
    pitta_effect: 0,
    kapha_effect: 0,
    anupana_tip: 'Sip warm cumin water.',
    best_time: 'anytime',
    avoid_at_night: 0,
    food_tags_json: '[]',
    ...overrides
  };
}

const SAMPLE_FOODS: FoodRow[] = [
  makeFoodRow({
    id: 1,
    name: 'Whole Wheat Phulka Roti',
    hindi_name: 'फुल्का रोटी',
    slug: 'phulka-roti',
    aliases_json: '["chapati","roti","phulka","wheat roti"]',
    default_unit: '1 roti'
  }),
  makeFoodRow({
    id: 2,
    name: 'Ghee Paratha',
    hindi_name: 'घी पराठा',
    slug: 'ghee-paratha',
    aliases_json: '["paratha","plain paratha","sada paratha"]',
    default_unit: '1 paratha',
    virya: 'ushna'
  }),
  makeFoodRow({
    id: 3,
    name: 'Aloo Paratha',
    hindi_name: 'आलू पराठा',
    slug: 'aloo-paratha',
    aliases_json: '["alu paratha","potato paratha"]',
    default_unit: '1 paratha',
    virya: 'ushna'
  }),
  makeFoodRow({
    id: 4,
    name: 'Masala Chai',
    hindi_name: 'मसाला चाय',
    slug: 'masala-chai',
    aliases_json: '["indian tea","adrak elaichi chai","chai"]',
    category: 'dairy_drink',
    default_unit: '1 cup',
    virya: 'ushna'
  }),
  makeFoodRow({
    id: 5,
    name: 'Yellow Moong Dal',
    hindi_name: 'पीली मूंग दाल',
    slug: 'yellow-moong-dal',
    aliases_json: '["moong dal","peeli dal","split mung"]',
    category: 'dal_legume',
    default_unit: '1 katori',
    virya: 'sheeta'
  }),
  makeFoodRow({
    id: 6,
    name: 'Plain Curd (Dahi)',
    hindi_name: 'ताजा दही',
    slug: 'plain-curd',
    aliases_json: '["yogurt","dahi","plain yogurt"]',
    category: 'dairy_drink',
    default_unit: '1 katori',
    virya: 'ushna'
  })
];

function createMockFoodsDb(rows: FoodRow[]): D1Database {
  return {
    prepare: () => ({
      bind: () => ({}),
      all: async () => ({ results: rows, success: true, meta: {} }),
      first: async () => null,
      run: async () => ({ success: true, meta: {} }),
      raw: async () => []
    })
  } as unknown as D1Database;
}

const TEST_ENV = {} as Env; // No GEMINI_API_KEY => zero external network calls

describe('Hinglish & English Voice Meal Parser', () => {
  it('resolves longest-phrase priority regression without mis-matching Ghee Paratha', async () => {
    const db = createMockFoodsDb(SAMPLE_FOODS);
    const res = await parseVoiceTranscript(
      'do aloo paratha makkhan ke saath aur ek cup masala chai',
      db,
      TEST_ENV
    );

    assert.equal(res.cooking_style, 'restaurant_ghee');
    assert.equal(res.matched_count, 2);
    assert.equal(res.items.length, 2);
    assert.equal(res.items[0].name, 'Aloo Paratha');
    assert.equal(res.items[0].quantity, 2);
    assert.equal(res.items[1].name, 'Masala Chai');
    assert.equal(res.items[1].quantity, 1);
    assert.ok(res.items.every((item) => item.name !== 'Ghee Paratha'));
  });

  it('parses Hindi and English quantity words including fractional portions', async () => {
    const db = createMockFoodsDb(SAMPLE_FOODS);

    const hindiRes = await parseVoiceTranscript(
      'ek katori moong dal, aadha cup dahi, dedh aloo paratha aur chaar phulka roti',
      db,
      TEST_ENV
    );
    assert.equal(hindiRes.matched_count, 4);
    assert.deepEqual(
      hindiRes.items.map((i) => ({ name: i.name, qty: i.quantity })),
      [
        { name: 'Yellow Moong Dal', qty: 1 },
        { name: 'Plain Curd (Dahi)', qty: 0.5 },
        { name: 'Aloo Paratha', qty: 1.5 },
        { name: 'Whole Wheat Phulka Roti', qty: 4 }
      ]
    );

    const mixedRes = await parseVoiceTranscript(
      'teen roti, dhai katori moong dal and 1.5 cup masala chai',
      db,
      TEST_ENV
    );
    assert.equal(mixedRes.matched_count, 3);
    assert.equal(mixedRes.items[0].quantity, 3);
    assert.equal(mixedRes.items[1].quantity, 2.5);
    assert.equal(mixedRes.items[2].quantity, 1.5);
  });

  it('distinguishes extra ghee/restaurant cues from clean home phrasing', async () => {
    const db = createMockFoodsDb(SAMPLE_FOODS);

    const cues = [
      '2 aloo paratha with butter',
      'bahar ka aloo paratha and chai',
      'dhaba style yellow moong dal with 2 roti',
      'extra ghee phulka roti with dal'
    ];
    for (const phrase of cues) {
      const res = await parseVoiceTranscript(phrase, db, TEST_ENV);
      assert.equal(res.cooking_style, 'restaurant_ghee', `Expected restaurant_ghee for: ${phrase}`);
    }

    const homeRes = await parseVoiceTranscript('2 phulka roti and 1 katori moong dal', db, TEST_ENV);
    assert.equal(homeRes.cooking_style, 'home');
    assert.equal(homeRes.items[0].cooking_style_hint, 'home');
  });

  it('handles empty, punctuation-heavy, and unknown-food transcripts gracefully', async () => {
    const db = createMockFoodsDb(SAMPLE_FOODS);

    const emptyRes = await parseVoiceTranscript('   ', db, TEST_ENV);
    assert.deepEqual(emptyRes, { cooking_style: 'home', items: [], matched_count: 0 });

    const punctFoodRes = await parseVoiceTranscript('... 2 aloo paratha!!! + ek masala chai???', db, TEST_ENV);
    assert.equal(punctFoodRes.matched_count, 2);
    assert.equal(punctFoodRes.items[0].name, 'Aloo Paratha');
    assert.equal(punctFoodRes.items[0].quantity, 2);
    assert.equal(punctFoodRes.items[1].name, 'Masala Chai');
    assert.equal(punctFoodRes.items[1].quantity, 1);

    const punctOnlyRes = await parseVoiceTranscript('... !!! ??? , +', db, TEST_ENV);
    assert.equal(punctOnlyRes.cooking_style, 'home');
    assert.equal(punctOnlyRes.items.length, 2);
    assert.equal(punctOnlyRes.matched_count, 2);

    const unknownRes = await parseVoiceTranscript('quasar smoothie bowl', db, TEST_ENV);
    assert.equal(unknownRes.cooking_style, 'home');
    assert.equal(unknownRes.items.length, 2);
    assert.equal(unknownRes.matched_count, 2);
  });
});
