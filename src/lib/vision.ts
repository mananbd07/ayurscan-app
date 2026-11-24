import type {
  Env,
  ScanMode,
  FoodRow,
  FoodItem,
  VisionDetectedItem,
  VisionAnalysisResult,
  CookingStyle
} from '../types';
import { parseFoodJsonFields } from './ayurveda';

export interface VisionOptions {
  scanMode: ScanMode;
  hint?: string;
  cookingStyle?: CookingStyle;
}

export async function analyzeFoodImageWithVision(
  env: Env,
  imageBytes: Uint8Array,
  mimeType: string,
  options: VisionOptions
): Promise<VisionAnalysisResult> {
  const apiKey = env.GEMINI_API_KEY?.trim();
  const scanMode = options.scanMode || 'plate';

  // Live Gemini AI path when API key is configured
  if (apiKey && apiKey.length > 5) {
    try {
      const base64Data = uint8ArrayToBase64(imageBytes);
      const result = await callGeminiVision(apiKey, base64Data, mimeType, scanMode, options.hint);
      return {
        ...result,
        vision_mode: 'live_gemini',
        requires_api_key_for_live_ai: false,
        scan_mode: scanMode
      };
    } catch (err) {
      console.warn('Gemini vision API error, falling back to smart demo analyzer:', err);
      // Fail forward gracefully to fallback analyzer
    }
  }

  // Smart Built-in Fallback Analyzer (Zero Crash / Seamless Offline & Demo Mode)
  return generateSmartFallback(scanMode, options.hint);
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function callGeminiVision(
  apiKey: string,
  base64Data: string,
  mimeType: string,
  scanMode: ScanMode,
  hint?: string
): Promise<Omit<VisionAnalysisResult, 'vision_mode' | 'requires_api_key_for_live_ai' | 'scan_mode'>> {
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastError: unknown = null;

  const systemPrompt = scanMode === 'label'
    ? `You are an Indian Nutrition, Food Chemistry & Ayurvedic Dravyaguna specialist.
Analyze this packaged Indian food label / ingredients photo.
Return STRICT JSON ONLY matching this schema:
{
  "label_audit": {
    "product_name": "string",
    "calories_per_serving": number,
    "red_flags": ["string"],
    "guna_classification": "sattvic" | "rajasic" | "tamasic",
    "ayurvedic_verdict": "string",
    "healthier_swap": "string"
  },
  "items": []
}`
    : `You are an Indian Nutrition & Ayurveda Food Vision specialist.
Analyze this meal photo (Indian dishes, rotis, dals, sabzis, rice, curries).
${hint ? `User hint: "${hint}".` : ''}
Return STRICT JSON ONLY matching this schema:
{
  "detected_cooking_style": "home" | "restaurant_ghee",
  "plate_notes": "Short description of meal",
  "items": [
    {
      "name": "Standard Indian food name in English (e.g. Whole Wheat Phulka Roti, Yellow Moong Dal, Dal Makhani)",
      "hindi_name": "Hindi script name",
      "estimated_unit": "e.g. 1 roti, 1 katori, 1 plate, 1 glass",
      "quantity": number,
      "cooking_style_hint": "home" | "restaurant_ghee",
      "estimated_calories_if_unknown": number,
      "estimated_virya_if_unknown": "ushna" | "sheeta" | "neutral"
    }
  ]
}`;

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 25000);

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType: mimeType || 'image/jpeg',
                    data: base64Data
                  }
                },
                { text: systemPrompt }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2
          }
        })
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Gemini HTTP ${response.status}: ${await response.text()}`);
      }

      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Empty Gemini response text');

      const parsed = JSON.parse(text);
      return {
        detected_cooking_style: parsed.detected_cooking_style || 'home',
        plate_notes: parsed.plate_notes || 'Detected Indian meal',
        items: Array.isArray(parsed.items) ? parsed.items : [],
        label_audit: parsed.label_audit
      };
    } catch (err) {
      lastError = err;
      continue;
    }
  }

  throw lastError || new Error('All Gemini models failed');
}

function generateSmartFallback(scanMode: ScanMode, hint?: string): VisionAnalysisResult {
  if (scanMode === 'label') {
    return {
      vision_mode: 'demo_fallback',
      requires_api_key_for_live_ai: true,
      scan_mode: 'label',
      plate_notes: 'Packaged snack label analyzed in Smart Demo Fallback mode.',
      items: [],
      label_audit: {
        product_name: hint ? `Packaged Snack (${hint})` : 'Instant Masala Noodles',
        calories_per_serving: 380,
        red_flags: [
          'Refined wheat flour (Maida) base creates heavy Ama in colon',
          'High saturated palm oil (18g fat per pack)',
          'Excessive sodium (850mg) aggravating Pitta and water retention',
          'Synthetic flavor enhancers (INS 627, 631)'
        ],
        guna_classification: 'tamasic',
        ayurvedic_verdict: 'Heavy, channel-blocking (Abhishyandi) processed food dousing metabolic digestive Agni.',
        healthier_swap: 'Homemade roasted poha, steamed sprouted moong chaat, or whole wheat millet noodles sautéed with vegetables.'
      }
    };
  }

  const hintLower = (hint || '').toLowerCase();

  let items: VisionDetectedItem[] = [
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
    },
    {
      name: 'Plain Curd (Dahi)',
      hindi_name: 'ताजा दही',
      estimated_unit: '1 katori',
      quantity: 1,
      cooking_style_hint: 'home'
    }
  ];

  if (hintLower.includes('paratha') || hintLower.includes('aloo')) {
    items = [
      {
        name: 'Aloo Paratha',
        hindi_name: 'आलू पराठा',
        estimated_unit: '1 paratha',
        quantity: 2,
        cooking_style_hint: 'home'
      },
      {
        name: 'Plain Curd (Dahi)',
        hindi_name: 'ताजा दही',
        estimated_unit: '1 katori',
        quantity: 1,
        cooking_style_hint: 'home'
      }
    ];
  } else if (hintLower.includes('chole') || hintLower.includes('bhatura')) {
    items = [
      {
        name: 'Bhatura',
        hindi_name: 'भटूरा',
        estimated_unit: '1 bhatura',
        quantity: 2,
        cooking_style_hint: 'restaurant_ghee'
      },
      {
        name: 'Chole Masala',
        hindi_name: 'छोले मसाला',
        estimated_unit: '1 katori',
        quantity: 1,
        cooking_style_hint: 'restaurant_ghee'
      }
    ];
  } else if (hintLower.includes('biryani') || hintLower.includes('chicken')) {
    items = [
      {
        name: 'Chicken Biryani',
        hindi_name: 'चिकन बिरयानी',
        estimated_unit: '1 plate',
        quantity: 1,
        cooking_style_hint: 'restaurant_ghee'
      }
    ];
  }

  return {
    vision_mode: 'demo_fallback',
    requires_api_key_for_live_ai: true,
    scan_mode: 'plate',
    detected_cooking_style: hintLower.includes('bhatura') || hintLower.includes('biryani') ? 'restaurant_ghee' : 'home',
    plate_notes: 'Indian Thali identified in Smart Demo Fallback mode. Add GEMINI_API_KEY to .dev.vars for live photo AI recognition.',
    items
  };
}

export async function matchVisionItemsToD1(
  db: D1Database,
  detectedItems: VisionDetectedItem[]
): Promise<Array<{ food: FoodItem; quantity: number }>> {
  if (detectedItems.length === 0) return [];

  const { results } = await db.prepare('SELECT * FROM foods').all<FoodRow>();
  const allFoods = (results || []).map(parseFoodJsonFields);

  const matchedList: Array<{ food: FoodItem; quantity: number }> = [];

  for (const item of detectedItems) {
    const rawName = (item.name || '').toLowerCase().trim();
    const qty = item.quantity > 0 ? item.quantity : 1;

    // 1. Exact or Slug match
    let matched = allFoods.find(
      (f) =>
        f.name.toLowerCase() === rawName ||
        f.slug.toLowerCase() === rawName ||
        f.hindi_name === item.hindi_name
    );

    // 2. Alias match
    if (!matched) {
      matched = allFoods.find((f) =>
        f.aliases.some((alias) => alias.toLowerCase() === rawName)
      );
    }

    // 3. Substring / Token match
    if (!matched) {
      const tokens = rawName.split(/\s+/).filter((t) => t.length > 2);
      matched = allFoods.find((f) => {
        const fName = f.name.toLowerCase();
        return tokens.some((token) => fName.includes(token));
      });
    }

    if (matched) {
      matchedList.push({ food: matched, quantity: qty });
    } else {
      // Graceful fallback dummy food item for unrecognized rare dishes
      const fallbackFood: FoodItem = {
        id: 9999 + Math.floor(Math.random() * 1000),
        name: item.name || 'Special Indian Dish',
        hindi_name: item.hindi_name || 'विशेष व्यंजन',
        slug: `custom-${Date.now()}`,
        category: 'sabzi',
        default_unit: item.estimated_unit || '1 serving',
        serving_grams: 150,
        calories_kcal: item.estimated_calories_if_unknown || 180,
        protein_g: 4.5,
        carbs_g: 22.0,
        fat_g: 6.0,
        fiber_g: 2.5,
        virya: item.estimated_virya_if_unknown || 'neutral',
        virya_intensity: 1,
        vata_effect: 0,
        pitta_effect: 0,
        kapha_effect: 0,
        anupana_tip: 'Sip warm water seasoned with roasted cumin post-meal.',
        best_time: 'anytime',
        avoid_at_night: 0,
        aliases: [],
        rasa: ['sweet'],
        guna: ['light'],
        food_tags: ['salty_savory']
      };
      matchedList.push({ food: fallbackFood, quantity: qty });
    }
  }

  return matchedList;
}
