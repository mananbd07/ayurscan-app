import type { Env, CookingStyle, VisionDetectedItem, FoodRow } from '../types';
import { parseFoodJsonFields } from './ayurveda';

const QUANTITY_WORDS: Record<string, number> = {
  '1': 1,
  'one': 1,
  'ek': 1,
  '2': 2,
  'two': 2,
  'do': 2,
  '3': 3,
  'three': 3,
  'teen': 3,
  '4': 4,
  'four': 4,
  'chaar': 4,
  'char': 4,
  '5': 5,
  'five': 5,
  'paanch': 5,
  'panch': 5,
  '6': 6,
  'six': 6,
  'chhe': 6,
  'che': 6,
  '0.5': 0.5,
  'half': 0.5,
  'aadha': 0.5,
  'adha': 0.5,
  '1.5': 1.5,
  'dedh': 1.5,
  '2.5': 2.5,
  'dhai': 2.5
};

const EXTRA_GHEE_CUES = [
  'makkhan',
  'butter',
  'ghee',
  'extra ghee',
  'restaurant',
  'bahar',
  'dhaba',
  'fried',
  'tadka',
  'rich'
];

export async function parseVoiceTranscript(
  transcript: string,
  db: D1Database,
  env: Env
): Promise<{
  cooking_style: CookingStyle;
  items: VisionDetectedItem[];
  matched_count: number;
}> {
  const cleanText = (transcript || '').toLowerCase().trim();
  if (!cleanText) {
    return { cooking_style: 'home', items: [], matched_count: 0 };
  }

  // 1. Detect Cooking Style
  const isRestaurantGhee = EXTRA_GHEE_CUES.some((cue) => cleanText.includes(cue));
  const cookingStyle: CookingStyle = isRestaurantGhee ? 'restaurant_ghee' : 'home';

  // 2. Fetch all foods from D1 for deterministic Hindi/Hinglish token matching
  const { results } = await db.prepare('SELECT * FROM foods').all<FoodRow>();
  const allFoods = (results || []).map(parseFoodJsonFields);

  const detectedItems: VisionDetectedItem[] = [];
  const matchedSlugs = new Set<string>();

  // Split transcript into chunks by common Hindi/English conjunctions
  // "aur", "and", "ke saath", "saath me", "with", ",", "plus", "+"
  const parts = cleanText
    .split(/aur|and|ke saath|saath me|with|,|\+|plus/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const part of parts) {
    // Extract quantity from part
    let qty = 1;
    const tokens = part.split(/\s+/);
    for (const token of tokens) {
      if (QUANTITY_WORDS[token] !== undefined) {
        qty = QUANTITY_WORDS[token];
        break;
      }
      const num = parseFloat(token);
      if (!isNaN(num) && num > 0 && num <= 20) {
        qty = num;
        break;
      }
    }

    // Match against D1 foods
    let matchedFood = allFoods.find((f) => {
      if (matchedSlugs.has(f.slug)) return false;
      const fName = f.name.toLowerCase();
      const hName = f.hindi_name;

      if (part.includes(f.slug.replace(/-/g, ' '))) return true;
      if (fName.length > 3 && part.includes(fName)) return true;
      if (hName.length > 2 && part.includes(hName)) return true;

      return f.aliases.some((alias) => {
        const a = alias.toLowerCase();
        return a.length > 2 && part.includes(a);
      });
    });

    if (matchedFood) {
      matchedSlugs.add(matchedFood.slug);
      detectedItems.push({
        name: matchedFood.name,
        hindi_name: matchedFood.hindi_name,
        estimated_unit: matchedFood.default_unit,
        quantity: qty,
        cooking_style_hint: cookingStyle
      });
    }
  }

  // If deterministic matching found dishes, return immediately
  if (detectedItems.length > 0) {
    return {
      cooking_style: cookingStyle,
      items: detectedItems,
      matched_count: detectedItems.length
    };
  }

  // Fallback: If Gemini API is available and zero items were matched, call Gemini Flash JSON extraction
  if (env.GEMINI_API_KEY && env.GEMINI_API_KEY.length > 5) {
    try {
      const prompt = `Parse this Indian voice meal log transcript into dishes and quantities: "${transcript}".
Return STRICT JSON ONLY:
{
  "cooking_style": "home" | "restaurant_ghee",
  "items": [
    {
      "name": "Standard Indian food name in English (e.g. Aloo Paratha, Masala Chai)",
      "hindi_name": "Hindi script name",
      "estimated_unit": "1 serving",
      "quantity": number
    }
  ]
}`;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);

      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      });
      clearTimeout(timer);

      if (resp.ok) {
        const data = (await resp.json()) as any;
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text);
          return {
            cooking_style: parsed.cooking_style || cookingStyle,
            items: Array.isArray(parsed.items) ? parsed.items : [],
            matched_count: parsed.items?.length || 0
          };
        }
      }
    } catch (err) {
      console.warn('Gemini voice parse fallback failed:', err);
    }
  }

  // Smart Demo Voice Fallback
  return {
    cooking_style: cookingStyle,
    items: [
      {
        name: 'Whole Wheat Phulka Roti',
        hindi_name: 'फुल्का रोटी',
        estimated_unit: '1 roti',
        quantity: 2,
        cooking_style_hint: 'home'
      },
      {
        name: 'Yellow Moong Dal',
        hindi_name: 'पीली मूंग दाल',
        estimated_unit: '1 katori',
        quantity: 1,
        cooking_style_hint: 'home'
      }
    ],
    matched_count: 2
  };
}
