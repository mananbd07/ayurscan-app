import type { Context } from 'hono';
import type { Env, FoodRow, IncompatibleRuleRow, PlateAnalysisRequest, FoodItem } from '../types';
import { parseFoodJsonFields, analyzePlate, type ItemWithFood } from '../lib/ayurveda';
import { probeGeminiVision } from '../lib/vision';

export async function handleHealth(c: Context<{ Bindings: Env }>) {
  try {
    const result = await c.env.DB.prepare('SELECT count(*) as count FROM foods').first<{ count: number }>();
    const visionConfigured = Boolean(c.env.GEMINI_API_KEY && c.env.GEMINI_API_KEY.trim().length > 0);
    const shouldProbe = c.req.query('probe_vision') === '1';

    const payload: Record<string, unknown> = {
      ok: true,
      service: 'ayurscan-api',
      food_count: result?.count ?? 0,
      vision_ai_configured: visionConfigured,
      timestamp: new Date().toISOString()
    };

    if (shouldProbe) {
      payload.vision_probe = await probeGeminiVision(c.env);
    }

    return c.json(payload);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Database error';
    return c.json({ ok: false, error: message }, 500);
  }
}

export async function handleGetFoods(c: Context<{ Bindings: Env }>) {
  try {
    const q = c.req.query('q')?.trim().toLowerCase() || '';
    const category = c.req.query('category')?.trim() || '';
    const virya = c.req.query('virya')?.trim().toLowerCase() || '';

    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (q) {
      conditions.push('(LOWER(name) LIKE ? OR LOWER(hindi_name) LIKE ? OR LOWER(aliases_json) LIKE ?)');
      const wild = `%${q}%`;
      params.push(wild, wild, wild);
    }

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }

    if (virya && (virya === 'ushna' || virya === 'sheeta' || virya === 'neutral')) {
      conditions.push('virya = ?');
      params.push(virya);
    }

    let query = 'SELECT * FROM foods';
    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }
    query += ' ORDER BY name ASC';

    const { results } = await c.env.DB.prepare(query).bind(...params).all<FoodRow>();
    const parsed = (results || []).map(parseFoodJsonFields);

    return c.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch foods';
    return c.json({ error: message }, 500);
  }
}

export async function handleGetFoodBySlug(c: Context<{ Bindings: Env }>) {
  try {
    const slug = c.req.param('slug')?.trim();
    if (!slug) {
      return c.json({ error: 'Food slug is required' }, 400);
    }

    const row = await c.env.DB.prepare('SELECT * FROM foods WHERE slug = ? LIMIT 1')
      .bind(slug)
      .first<FoodRow>();

    if (!row) {
      return c.json({ error: 'Food not found' }, 404);
    }

    return c.json(parseFoodJsonFields(row));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch food details';
    return c.json({ error: message }, 500);
  }
}

export async function handleAnalyzePlateRules(c: Context<{ Bindings: Env }>) {
  try {
    let body: PlateAnalysisRequest;
    try {
      const rawText = (await c.req.text()).replace(/^\uFEFF/, '').trim();
      body = JSON.parse(rawText) as PlateAnalysisRequest;
    } catch {
      return c.json({ error: 'Invalid JSON body' }, 400);
    }

    if (!body || !Array.isArray(body.items) || body.items.length === 0) {
      return c.json({ error: 'Please provide at least one food item in the items array' }, 400);
    }

    // Filter valid positive items
    const validItems = body.items.filter((it) => typeof it.food_id === 'number' && it.quantity > 0);
    if (validItems.length === 0) {
      return c.json({ error: 'No items with positive quantity provided' }, 400);
    }

    const foodIds = Array.from(new Set(validItems.map((it) => it.food_id)));
    const placeholders = foodIds.map(() => '?').join(',');

    // Fetch foods and rules in parallel
    const [foodsRes, rulesRes] = await Promise.all([
      c.env.DB.prepare(`SELECT * FROM foods WHERE id IN (${placeholders})`).bind(...foodIds).all<FoodRow>(),
      c.env.DB.prepare('SELECT * FROM incompatible_rules').all<IncompatibleRuleRow>()
    ]);

    const foodMap = new Map<number, FoodItem>();
    for (const row of foodsRes.results || []) {
      foodMap.set(row.id, parseFoodJsonFields(row));
    }

    const itemsWithFood: ItemWithFood[] = [];
    for (const item of validItems) {
      const food = foodMap.get(item.food_id);
      if (food) {
        itemsWithFood.push({
          food,
          quantity: item.quantity
        });
      } else if (item.detected_name || item.calories_kcal !== undefined) {
        itemsWithFood.push({
          food: {
            id: item.food_id,
            name: item.detected_name || 'Custom Dish',
            hindi_name: '',
            slug: `vision-${item.food_id}`,
            category: 'sabzi',
            default_unit: item.unit_label || '1 serving',
            serving_grams: 120,
            calories_kcal: item.calories_kcal ?? 150,
            protein_g: item.protein_g ?? 3,
            carbs_g: item.carbs_g ?? 20,
            fat_g: item.fat_g ?? 4,
            fiber_g: item.fiber_g ?? 2.5,
            virya: item.virya || 'neutral',
            virya_intensity: 1,
            vata_effect: item.vata_effect ?? 0,
            pitta_effect: item.pitta_effect ?? 0,
            kapha_effect: item.kapha_effect ?? 0,
            anupana_tip: '',
            best_time: 'anytime',
            avoid_at_night: 0,
            aliases: [],
            rasa: ['sweet'],
            guna: ['light'],
            food_tags: []
          },
          quantity: item.quantity
        });
      }
    }

    if (itemsWithFood.length === 0) {
      return c.json({ error: 'None of the requested food IDs were found in the database' }, 404);
    }

    const result = analyzePlate(itemsWithFood, rulesRes.results || [], {
      cookingStyle: body.cooking_style,
      mealTime: body.meal_time
    });

    return c.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Plate analysis failed';
    return c.json({ error: message }, 500);
  }
}

export async function handleGetImage(c: Context<{ Bindings: Env }>) {
  try {
    const key = c.req.param('key');
    if (!key) {
      return c.json({ error: 'Image key is required' }, 400);
    }

    if (!c.env.BUCKET) {
      return c.json({ error: 'R2 storage is not configured' }, 503);
    }

    const object = await c.env.BUCKET.get(key);
    if (!object) {
      return c.json({ error: 'Image not found' }, 404);
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    if (!headers.get('content-type')) {
      if (key.endsWith('.png')) headers.set('content-type', 'image/png');
      else if (key.endsWith('.webp')) headers.set('content-type', 'image/webp');
      else headers.set('content-type', 'image/jpeg');
    }
    headers.set('cache-control', 'public, max-age=86400');

    return new Response(object.body, { headers });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to retrieve image';
    return c.json({ error: message }, 500);
  }
}
