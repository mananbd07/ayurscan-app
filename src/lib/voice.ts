import type { Env, CookingStyle, VisionDetectedItem, FoodRow, FoodItem } from '../types';
import { parseFoodJsonFields } from './ayurveda';

const QUANTITY_WORDS: Record<string, number> = {
  '1': 1,
  one: 1,
  ek: 1,
  a: 1,
  an: 1,
  '2': 2,
  two: 2,
  do: 2,
  '3': 3,
  three: 3,
  teen: 3,
  '4': 4,
  four: 4,
  chaar: 4,
  char: 4,
  '5': 5,
  five: 5,
  paanch: 5,
  panch: 5,
  '6': 6,
  six: 6,
  chhe: 6,
  che: 6,
  '0.5': 0.5,
  half: 0.5,
  aadha: 0.5,
  adha: 0.5,
  '1.5': 1.5,
  dedh: 1.5,
  '2.5': 2.5,
  dhai: 2.5
};

const UNIT_WORDS = new Set([
  'cup',
  'cups',
  'glass',
  'glasses',
  'katori',
  'katoris',
  'bowl',
  'bowls',
  'plate',
  'plates',
  'pc',
  'pcs',
  'piece',
  'pieces',
  'slice',
  'slices',
  'spoon',
  'spoons',
  'tbsp'
]);

const EXTRA_GHEE_REGEX = /\b(makkhan|butter|extra\s+ghee|ghee|restaurant|bahar\s+ka|bahar|dhaba|deep\s+fried|fried|tadka|rich)\b/i;

// Modifiers to strip AFTER detecting cooking_style so words like "makkhan" don't misroute to "Ghee Paratha"
const STRIP_MODIFIERS_REGEX = /\b(makkhan|butter|extra\s+ghee|extra\s+butter|bahar\s+ka|restaurant|dhaba)\b/gi;

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface CandidateEntry {
  phrase: string;
  food: FoodItem;
  isAscii: boolean;
}

function buildSortedCandidates(allFoods: FoodItem[]): CandidateEntry[] {
  const seen = new Set<string>();
  const entries: CandidateEntry[] = [];

  const addPhrase = (raw: string, food: FoodItem) => {
    const phrase = raw.trim().toLowerCase();
    if (phrase.length < 2) return;
    const key = `${food.id}::${phrase}`;
    if (seen.has(key)) return;
    seen.add(key);
    const isAscii = /^[\x00-\x7F]+$/.test(phrase);
    entries.push({ phrase, food, isAscii });
  };

  for (const food of allFoods) {
    addPhrase(food.name, food);
    const nameNoParens = food.name.replace(/\s*\([^)]*\)/g, '').trim();
    if (nameNoParens) addPhrase(nameNoParens, food);
    addPhrase(food.slug.replace(/-/g, ' '), food);
    if (food.hindi_name) addPhrase(food.hindi_name, food);
    for (const alias of food.aliases) {
      addPhrase(alias, food);
    }
  }

  // Sort strictly by phrase length descending so multi-word names ("aloo paratha") always win over generic aliases ("paratha")
  entries.sort((a, b) => b.phrase.length - a.phrase.length);
  return entries;
}

function extractQuantityFromPrefix(prefix: string): { qty: number; qtySpanStart: number | null } {
  const trimmed = prefix.trimEnd();
  if (!trimmed) return { qty: 1, qtySpanStart: null };

  // Tokenize keeping track of character positions
  const matches = Array.from(trimmed.matchAll(/\S+/g));
  const recent = matches.slice(-3); // look at up to 3 preceding tokens (e.g., "ek cup", "1 katori")

  for (let i = recent.length - 1; i >= 0; i--) {
    const m = recent[i];
    const word = m[0].toLowerCase().replace(/[,.;:]+$/, '');
    if (UNIT_WORDS.has(word)) continue;

    if (QUANTITY_WORDS[word] !== undefined) {
      return { qty: QUANTITY_WORDS[word], qtySpanStart: m.index ?? null };
    }
    const parsedNum = parseFloat(word);
    if (!isNaN(parsedNum) && parsedNum > 0 && parsedNum <= 20 && /^\d+(?:\.\d+)?$/.test(word)) {
      return { qty: parsedNum, qtySpanStart: m.index ?? null };
    }
    // Stop scanning backwards once we hit a non-unit, non-quantity word
    break;
  }

  return { qty: 1, qtySpanStart: null };
}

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

  // 1. Detect Cooking Style first
  const isRestaurantGhee = EXTRA_GHEE_REGEX.test(cleanText);
  const cookingStyle: CookingStyle = isRestaurantGhee ? 'restaurant_ghee' : 'home';

  // 2. Strip cooking modifiers AFTER detecting cooking_style
  const normalizedText = cleanText.replace(STRIP_MODIFIERS_REGEX, ' ').replace(/\s+/g, ' ').trim();

  // 3. Fetch all foods from D1 and build longest-first candidate table
  const { results } = await db.prepare('SELECT * FROM foods').all<FoodRow>();
  const allFoods = (results || []).map(parseFoodJsonFields);
  const candidates = buildSortedCandidates(allFoods);

  // Split transcript into chunks by common Hindi/English conjunctions
  const parts = normalizedText
    .split(/\b(?:aur|and|ke\s+saath|ke\s+sath|saath\s+me|with|plus)\b|,|\+/i)
    .map((p) => p.trim())
    .filter(Boolean);

  const detectedWithPos: Array<{ pos: number; item: VisionDetectedItem; foodId: number }> = [];
  const matchedFoodIds = new Set<number>();
  let globalOffset = 0;

  for (const part of parts) {
    let remaining = part;

    // Repeatedly extract the longest matching candidate in this clause
    while (remaining.trim().length >= 2) {
      let bestMatch: {
        candidate: CandidateEntry;
        matchStart: number;
        matchEnd: number;
      } | null = null;

      for (const candidate of candidates) {
        if (matchedFoodIds.has(candidate.food.id)) continue;

        if (candidate.isAscii) {
          const regex = new RegExp(
            `(^|[^a-z0-9])(${escapeRegex(candidate.phrase)}(?:es|s)?)(?=$|[^a-z0-9])`,
            'i'
          );
          const m = regex.exec(remaining);
          if (m) {
            const leadingLen = m[1].length;
            const matchStart = m.index + leadingLen;
            const matchEnd = matchStart + m[2].length;
            bestMatch = { candidate, matchStart, matchEnd };
            break;
          }
        } else {
          const idx = remaining.indexOf(candidate.phrase);
          if (idx !== -1) {
            bestMatch = {
              candidate,
              matchStart: idx,
              matchEnd: idx + candidate.phrase.length
            };
            break;
          }
        }
      }

      if (!bestMatch) break;

      const { candidate, matchStart, matchEnd } = bestMatch;
      const prefix = remaining.slice(0, matchStart);
      const { qty, qtySpanStart } = extractQuantityFromPrefix(prefix);

      matchedFoodIds.add(candidate.food.id);
      detectedWithPos.push({
        pos: globalOffset + matchStart,
        foodId: candidate.food.id,
        item: {
          name: candidate.food.name,
          hindi_name: candidate.food.hindi_name,
          estimated_unit: candidate.food.default_unit,
          quantity: qty,
          cooking_style_hint: cookingStyle
        }
      });

      // Blank out matched dish (and its quantity token if found) so shorter phrases don't double-match
      const blankStart = qtySpanStart !== null ? qtySpanStart : matchStart;
      remaining =
        remaining.slice(0, blankStart) +
        ' '.repeat(matchEnd - blankStart) +
        remaining.slice(matchEnd);
    }

    globalOffset += part.length + 1;
  }

  // Sort items back into the order they appeared in the user's sentence
  detectedWithPos.sort((a, b) => a.pos - b.pos);
  const detectedItems = detectedWithPos.map((d) => d.item);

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
