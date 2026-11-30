import type {
  Env,
  ScanMode,
  FoodRow,
  FoodItem,
  VisionDetectedItem,
  VisionAnalysisResult,
  VisionProbeResult,
  CookingStyle
} from '../types';
import { parseFoodJsonFields } from './ayurveda';

export interface VisionOptions {
  scanMode: ScanMode;
  hint?: string;
  cookingStyle?: CookingStyle;
}

const GEMINI_MODELS = ['gemini-3.5-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'];

const GENERIC_MODIFIERS = new Set([
  'steamed',
  'fried',
  'roasted',
  'plain',
  'fresh',
  'hot',
  'cold',
  'warm',
  'spicy',
  'sweet',
  'home',
  'style',
  'curry',
  'masala',
  'sabzi',
  'dal',
  'roti',
  'rice',
  'juice',
  'salad',
  'bowl',
  'plate',
  'cup',
  'glass',
  'slice',
  'slices',
  'whole',
  'indian',
  'cooked'
]);

function cleanApiKey(raw?: string): string {
  return (raw || '').trim().replace(/^['"]|['"]$/g, '').trim();
}

export function sanitizeDiagnostic(message: string, apiKey?: string): string {
  let cleaned = (message || 'Unknown error')
    .replace(/key=[^&\s"']+/gi, 'key=[REDACTED]')
    .replace(/AIzaSy[0-9A-Za-z_-]+/g, '[REDACTED]');
  if (apiKey && apiKey.length > 4) {
    cleaned = cleaned.split(apiKey).join('[REDACTED]');
  }
  return cleaned.slice(0, 260);
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunks: string[] = [];
  const chunkSize = 8192;
  for (let i = 0; i < bytes.byteLength; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.byteLength));
    chunks.push(String.fromCharCode(...slice));
  }
  return btoa(chunks.join(''));
}

export function extractJsonFromGeminiText(raw: string): any {
  let cleaned = (raw || '').trim();
  // Remove markdown ```json ... ``` or ``` ... ``` fences
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Malformed JSON returned by Gemini Vision');
  }
}

function extractGoogleError(status: number, rawBody: string, apiKey?: string): { status: number; reason: string } {
  let reason = `HTTP ${status}`;
  try {
    const parsed = JSON.parse(rawBody) as { error?: { message?: string; status?: string } };
    if (parsed?.error?.message) {
      reason = `HTTP ${status}: ${parsed.error.message}`;
    } else if (rawBody) {
      reason = `HTTP ${status}: ${rawBody.slice(0, 180)}`;
    }
  } catch {
    if (rawBody) {
      reason = `HTTP ${status}: ${rawBody.slice(0, 180)}`;
    }
  }
  return { status, reason: sanitizeDiagnostic(reason, apiKey) };
}

export async function probeGeminiVision(env: Env): Promise<VisionProbeResult> {
  const apiKey = cleanApiKey(env.GEMINI_API_KEY);
  if (!apiKey || apiKey.length < 10) {
    return { ok: false, status: 0, reason: 'GEMINI_API_KEY is not configured or invalid' };
  }

  let lastStatus = 0;
  let lastReason = 'Probe failed';

  for (const model of GEMINI_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'OK' }] }],
          generationConfig: { maxOutputTokens: 16 }
        })
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        return { ok: true, model };
      }

      const rawText = await response.text();
      const extracted = extractGoogleError(response.status, rawText, apiKey);
      lastStatus = extracted.status;
      lastReason = `${model}: ${extracted.reason}`;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Network or timeout error';
      lastStatus = 0;
      lastReason = `${model}: ${sanitizeDiagnostic(msg, apiKey)}`;
    }
  }

  return { ok: false, status: lastStatus, reason: lastReason };
}

export async function analyzeFoodImageWithVision(
  env: Env,
  imageBytes: Uint8Array,
  mimeType: string,
  options: VisionOptions
): Promise<VisionAnalysisResult> {
  const apiKey = cleanApiKey(env.GEMINI_API_KEY);
  const scanMode = options.scanMode || 'plate';

  // Live Gemini AI path when API key is configured
  if (apiKey && apiKey.length >= 10) {
    try {
      const base64Data = uint8ArrayToBase64(imageBytes);
      const { parsed, model } = await callGeminiVision(
        apiKey,
        base64Data,
        mimeType,
        scanMode,
        options.hint
      );

      return {
        ...parsed,
        vision_mode: 'gemini_live',
        requires_api_key_for_live_ai: false,
        vision_model: model,
        scan_mode: scanMode
      };
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : 'Vision request failed';
      const sanitizedReason = sanitizeDiagnostic(rawMsg, apiKey);
      console.warn('Gemini vision fallback triggered:', sanitizedReason);
      return generateSmartFallback(scanMode, options.hint, {
        hasApiKey: true,
        errorReason: sanitizedReason
      });
    }
  }

  // Smart Built-in Fallback Analyzer when no API key is configured
  return generateSmartFallback(scanMode, options.hint, { hasApiKey: false });
}

async function callGeminiVision(
  apiKey: string,
  base64Data: string,
  mimeType: string,
  scanMode: ScanMode,
  hint?: string
): Promise<{
  parsed: Omit<
    VisionAnalysisResult,
    'vision_mode' | 'requires_api_key_for_live_ai' | 'scan_mode' | 'vision_error_reason' | 'vision_model'
  >;
  model: string;
}> {
  let lastErrorMsg = 'All Gemini models failed';

  const systemPrompt =
    scanMode === 'label'
      ? `You are an Indian Nutrition, Food Chemistry & Ayurvedic Dravyaguna specialist.
Analyze this packaged Indian food label / ingredients photo.
Return STRICT JSON ONLY (no markdown fences) matching this exact schema:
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
      : `You are an Indian Nutrition & Ayurvedic Dravyaguna Food Vision specialist.
Analyze this food photo carefully. It may show a SINGLE fruit or ingredient (e.g. Kiwi, Apple, Banana, Mango, Guava, Papaya, Pomegranate, Avocado, Almond) OR a full multi-item Indian meal/thali (rotis, dals, sabzis, rice, curries, snacks, drinks).
${hint ? `User hint: "${hint}".` : ''}
Identify every visible edible item accurately by its real name. Never hallucinate items that are not in the photo.
Return STRICT JSON ONLY (no markdown fences) matching this exact schema:
{
  "detected_cooking_style": "home" | "restaurant_ghee",
  "plate_notes": "Short accurate description of what is visible in the photo",
  "items": [
    {
      "name": "Standard food name in English (e.g. Kiwi, Apple, Whole Wheat Phulka Roti, Yellow Moong Dal, Dal Makhani)",
      "hindi_name": "Hindi script name (e.g. कीवी, सेब, फुल्का रोटी)",
      "estimated_unit": "e.g. 1 whole fruit, 1 roti, 1 katori, 1 plate, 1 glass",
      "quantity": number,
      "cooking_style_hint": "home" | "restaurant_ghee",
      "estimated_calories_if_unknown": number,
      "protein_g": number,
      "carbs_g": number,
      "fat_g": number,
      "fiber_g": number,
      "estimated_virya_if_unknown": "ushna" | "sheeta" | "neutral",
      "vata_effect": -1 | 0 | 1,
      "pitta_effect": -1 | 0 | 1,
      "kapha_effect": -1 | 0 | 1,
      "anupana_tip": "Short Ayurvedic balancing tip"
    }
  ]
}`;

  for (const model of GEMINI_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 18000);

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
                  inline_data: {
                    mime_type: mimeType || 'image/jpeg',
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
        const rawErr = await response.text();
        const extracted = extractGoogleError(response.status, rawErr, apiKey);
        lastErrorMsg = `${model}: ${extracted.reason}`;
        continue;
      }

      const data = (await response.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{ text?: string; thought?: boolean }>;
          };
        }>;
      };

      const parts = data.candidates?.[0]?.content?.parts || [];
      // Filter out Gemini 2.5 thinking parts if present and select final JSON text part
      const textPart = parts.filter((p) => !p.thought && typeof p.text === 'string').pop();
      const rawText = textPart?.text || parts[0]?.text;

      if (!rawText) {
        lastErrorMsg = `${model}: Empty response content from Gemini`;
        continue;
      }

      const parsedJson = extractJsonFromGeminiText(rawText);
      return {
        model,
        parsed: {
          detected_cooking_style: parsedJson.detected_cooking_style || 'home',
          plate_notes: parsedJson.plate_notes || 'Detected meal via Gemini Vision',
          items: Array.isArray(parsedJson.items) ? parsedJson.items : [],
          label_audit: parsedJson.label_audit
        }
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Request failed';
      lastErrorMsg = `${model}: ${sanitizeDiagnostic(msg, apiKey)}`;
      continue;
    }
  }

  throw new Error(lastErrorMsg);
}

function generateSmartFallback(
  scanMode: ScanMode,
  hint: string | undefined,
  meta: { hasApiKey: boolean; errorReason?: string }
): VisionAnalysisResult {
  if (scanMode === 'label') {
    return {
      vision_mode: 'demo_fallback',
      requires_api_key_for_live_ai: !meta.hasApiKey,
      vision_error_reason: meta.errorReason,
      scan_mode: 'label',
      plate_notes: meta.errorReason
        ? `Fallback label analysis (${meta.errorReason})`
        : 'Packaged snack label analyzed in Smart Demo Fallback mode.',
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

  if (hintLower.includes('kiwi')) {
    items = [
      {
        name: 'Kiwi',
        hindi_name: 'कीवी',
        estimated_unit: '1 whole fruit',
        quantity: 1,
        cooking_style_hint: 'home'
      }
    ];
  } else if (hintLower.includes('paratha') || hintLower.includes('aloo')) {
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
    requires_api_key_for_live_ai: !meta.hasApiKey,
    vision_error_reason: meta.errorReason,
    scan_mode: 'plate',
    detected_cooking_style:
      hintLower.includes('bhatura') || hintLower.includes('biryani') ? 'restaurant_ghee' : 'home',
    plate_notes: meta.errorReason
      ? `Fallback meal analysis (${meta.errorReason})`
      : 'Indian Thali identified in Smart Demo Fallback mode.',
    items
  };
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function wordBoundaryContains(haystack: string, needle: string): boolean {
  if (!needle || needle.length < 2) return false;
  if (!/^[\x00-\x7F]+$/.test(needle)) {
    return haystack.includes(needle);
  }
  const regex = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(needle)}s?(?:$|[^a-z0-9])`, 'i');
  return regex.test(haystack);
}

export async function matchVisionItemsToD1(
  db: D1Database,
  detectedItems: VisionDetectedItem[]
): Promise<Array<{ food: FoodItem; quantity: number }>> {
  if (detectedItems.length === 0) return [];

  const { results } = await db.prepare('SELECT * FROM foods').all<FoodRow>();
  const allFoods = (results || []).map(parseFoodJsonFields);

  const matchedList: Array<{ food: FoodItem; quantity: number }> = [];

  for (let idx = 0; idx < detectedItems.length; idx++) {
    const item = detectedItems[idx];
    const rawName = (item.name || '').toLowerCase().trim();
    const qty = item.quantity > 0 ? item.quantity : 1;

    // 1. Exact Name, Stripped-Parentheses Name, Slug, or Hindi Name Match
    let matched = allFoods.find((f) => {
      const fName = f.name.toLowerCase();
      const fBase = fName.replace(/\s*\([^)]*\)/g, '').trim();
      const fSlug = f.slug.replace(/-/g, ' ').toLowerCase();
      return (
        fName === rawName ||
        fBase === rawName ||
        fSlug === rawName ||
        f.slug.toLowerCase() === rawName ||
        (item.hindi_name && f.hindi_name === item.hindi_name)
      );
    });

    // 2. Exact Alias Match
    if (!matched) {
      matched = allFoods.find((f) =>
        f.aliases.some((alias) => alias.toLowerCase().trim() === rawName)
      );
    }

    // 3. Longest Phrase Word-Boundary Containment (e.g. "Fresh Green Kiwi" -> "Kiwi")
    if (!matched && rawName.length >= 3) {
      let bestScore = 0;
      let bestCandidate: FoodItem | undefined;

      for (const f of allFoods) {
        const phrases = [
          f.name.replace(/\s*\([^)]*\)/g, '').toLowerCase().trim(),
          f.slug.replace(/-/g, ' ').toLowerCase().trim(),
          ...f.aliases.map((a) => a.toLowerCase().trim())
        ].filter((p) => p.length >= 3);

        for (const p of phrases) {
          if (wordBoundaryContains(rawName, p) || (rawName.length >= 4 && wordBoundaryContains(p, rawName))) {
            const score = p.length;
            if (score > bestScore) {
              bestScore = score;
              bestCandidate = f;
            }
          }
        }
      }

      if (bestCandidate) matched = bestCandidate;
    }

    // 4. Meaningful Non-Generic Token Overlap (ignore generic words like "steamed", "fried", "curry")
    if (!matched) {
      const coreTokens = rawName
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 4 && !GENERIC_MODIFIERS.has(t));

      if (coreTokens.length > 0) {
        matched = allFoods.find((f) => {
          const fBase = f.name.replace(/\s*\([^)]*\)/g, '').toLowerCase();
          return coreTokens.every((t) => wordBoundaryContains(fBase, t));
        });
      }
    }

    if (matched) {
      matchedList.push({ food: matched, quantity: qty });
    } else {
      // Unmatched rare dish or single ingredient: preserve rich Gemini Vision macros & Ayurvedic estimates
      const fallbackFood: FoodItem = {
        id: 9000 + idx,
        name: item.name || 'Special Dish',
        hindi_name: item.hindi_name || 'विशेष व्यंजन',
        slug: `vision-${Date.now()}-${idx}`,
        category: 'sabzi',
        default_unit: item.estimated_unit || '1 serving',
        serving_grams: 120,
        calories_kcal: item.estimated_calories_if_unknown ?? 150,
        protein_g: item.protein_g ?? 3.0,
        carbs_g: item.carbs_g ?? 20.0,
        fat_g: item.fat_g ?? 4.0,
        fiber_g: item.fiber_g ?? 2.5,
        virya: item.estimated_virya_if_unknown || 'neutral',
        virya_intensity: 1,
        vata_effect: item.vata_effect ?? 0,
        pitta_effect: item.pitta_effect ?? 0,
        kapha_effect: item.kapha_effect ?? 0,
        anupana_tip:
          item.anupana_tip || 'Pair with warm cumin water or light digestive spices post-meal.',
        best_time: 'anytime',
        avoid_at_night: 0,
        aliases: [],
        rasa: ['sweet'],
        guna: ['light'],
        food_tags: []
      };
      matchedList.push({ food: fallbackFood, quantity: qty });
    }
  }

  return matchedList;
}
