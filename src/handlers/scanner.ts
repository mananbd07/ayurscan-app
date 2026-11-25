import type { Context } from 'hono';
import type {
  Env,
  FoodRow,
  IncompatibleRuleRow,
  CookingStyle,
  MealTime,
  ScanMode,
  PlateInputItem
} from '../types';
import { analyzePlate, parseFoodJsonFields, type ItemWithFood } from '../lib/ayurveda';
import { analyzeFoodImageWithVision, matchVisionItemsToD1 } from '../lib/vision';
import { getAuthIdentity, generateRandomToken } from '../lib/auth';
import { recalculateAvatarState } from '../lib/avatar';

export async function handleScanFood(c: Context<{ Bindings: Env }>) {
  try {
    const contentType = c.req.header('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return c.json({ error: 'Expected multipart/form-data with image' }, 400);
    }

    const formData = await c.req.formData();
    const rawImage = formData.get('image');
    if (!rawImage || typeof rawImage === 'string' || typeof (rawImage as any).arrayBuffer !== 'function') {
      return c.json({ error: 'Image file is required' }, 400);
    }
    const imageFile = rawImage as File;

    const scanMode = (formData.get('scan_mode') as ScanMode) || 'plate';
    const cookingStyle = (formData.get('cooking_style') as CookingStyle) || 'home';
    const mealTime = (formData.get('meal_time') as MealTime) || 'afternoon';
    const hint = (formData.get('hint') as string) || '';

    const mimeType = imageFile.type || 'image/jpeg';
    const arrayBuffer = await imageFile.arrayBuffer();
    const imageBytes = new Uint8Array(arrayBuffer);

    if (imageBytes.length > 8 * 1024 * 1024) {
      return c.json({ error: 'Image size exceeds 8MB limit' }, 400);
    }

    // Upload to R2 if bucket configured
    let imageKey: string | null = null;
    if (c.env.BUCKET && imageBytes.length > 0) {
      const ext = mimeType.includes('png')
        ? 'png'
        : mimeType.includes('webp')
        ? 'webp'
        : 'jpg';
      imageKey = `meals/${Date.now()}-${generateRandomToken(8)}.${ext}`;
      try {
        await c.env.BUCKET.put(imageKey, imageBytes, {
          httpMetadata: { contentType: mimeType }
        });
      } catch (err) {
        console.warn('R2 upload failed, continuing analysis:', err);
        imageKey = null;
      }
    }

    // Step 1: Vision Model Analysis (Gemini Flash or Smart Demo Fallback)
    const visionRes = await analyzeFoodImageWithVision(c.env, imageBytes, mimeType, {
      scanMode,
      hint,
      cookingStyle
    });

    // Step 2: Match detected items to D1 database
    const matchedItems = await matchVisionItemsToD1(c.env.DB, visionRes.items);

    // Step 3: Fetch rules and run deterministic Ayurvedic Plate Engine
    const { results: rules } = await c.env.DB.prepare(
      'SELECT * FROM incompatible_rules'
    ).all<IncompatibleRuleRow>();

    const identity = await getAuthIdentity(c);
    const userPrakriti = identity.user
      ? {
          primary: identity.user.prakriti_primary,
          secondary: identity.user.prakriti_secondary
        }
      : undefined;

    const analysis = analyzePlate(matchedItems, rules || [], {
      cookingStyle: visionRes.detected_cooking_style || cookingStyle,
      mealTime,
      userPrakriti
    });

    return c.json({
      ok: true,
      vision_mode: visionRes.vision_mode,
      requires_api_key_for_live_ai: visionRes.requires_api_key_for_live_ai,
      vision_error_reason: visionRes.vision_error_reason || null,
      vision_model: visionRes.vision_model || null,
      image_key: imageKey,
      image_url: imageKey ? `/images/${imageKey}` : null,
      scan_mode: scanMode,
      plate_notes: visionRes.plate_notes,
      detected_items: visionRes.items,
      label_audit: visionRes.label_audit || null,
      analysis
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Food scan failed';
    return c.json({ ok: false, error: message }, 500);
  }
}

export async function handleCreateMeal(c: Context<{ Bindings: Env }>) {
  try {
    const rawText = (await c.req.text()).replace(/^\uFEFF/, '').trim();
    const body = JSON.parse(rawText) as {
      items: PlateInputItem[];
      cooking_style?: CookingStyle;
      meal_type?: 'breakfast' | 'lunch' | 'snack' | 'dinner';
      meal_time?: MealTime;
      scan_mode?: ScanMode;
      image_key?: string | null;
      notes?: string;
    };

    if (!body || !Array.isArray(body.items) || body.items.length === 0) {
      return c.json({ error: 'At least one food item is required' }, 400);
    }

    const identity = await getAuthIdentity(c);
    const cookingStyle = body.cooking_style || 'home';
    const mealTime = body.meal_time || 'afternoon';
    const mealType = body.meal_type || (mealTime === 'morning' ? 'breakfast' : mealTime === 'dinner' ? 'dinner' : 'lunch');
    const scanMode = body.scan_mode || 'plate';
    const imageKey = body.image_key || null;
    const notes = body.notes || '';

    // Fetch foods and rules for exact server calculation
    const validItems = body.items.filter((it) => it.quantity > 0);
    const foodIds = validItems.map((it) => it.food_id).filter((id) => typeof id === 'number' && id < 9000);

    let dbFoodsMap = new Map<number, ReturnType<typeof parseFoodJsonFields>>();
    if (foodIds.length > 0) {
      const placeholders = foodIds.map(() => '?').join(',');
      const foodsRes = await c.env.DB.prepare(
        `SELECT * FROM foods WHERE id IN (${placeholders})`
      ).bind(...foodIds).all<FoodRow>();

      for (const row of foodsRes.results || []) {
        dbFoodsMap.set(row.id, parseFoodJsonFields(row));
      }
    }

    const { results: rulesRes } = await c.env.DB.prepare(
      'SELECT * FROM incompatible_rules'
    ).all<IncompatibleRuleRow>();

    const itemsWithFood: ItemWithFood[] = [];
    for (const item of validItems) {
      const existingFood = dbFoodsMap.get(item.food_id);
      if (existingFood) {
        itemsWithFood.push({ food: existingFood, quantity: item.quantity });
      } else {
        // Fallback food for custom/unmatched items
        itemsWithFood.push({
          food: {
            id: item.food_id,
            name: item.detected_name || 'Custom Dish',
            hindi_name: '',
            slug: `custom-${item.food_id}`,
            category: 'sabzi',
            default_unit: item.unit_label || '1 serving',
            serving_grams: 150,
            calories_kcal: item.calories_kcal || 150,
            protein_g: item.protein_g ?? 4,
            carbs_g: item.carbs_g ?? 20,
            fat_g: item.fat_g ?? 5,
            fiber_g: item.fiber_g ?? 2,
            virya: item.virya || 'neutral',
            virya_intensity: 1,
            vata_effect: item.vata_effect || 0,
            pitta_effect: item.pitta_effect || 0,
            kapha_effect: item.kapha_effect || 0,
            anupana_tip: '',
            best_time: 'anytime',
            avoid_at_night: 0,
            aliases: [],
            rasa: ['sweet'],
            guna: ['light'],
            food_tags: ['salty_savory']
          },
          quantity: item.quantity
        });
      }
    }

    const userPrakriti = identity.user
      ? {
          primary: identity.user.prakriti_primary,
          secondary: identity.user.prakriti_secondary
        }
      : undefined;

    const analysis = analyzePlate(itemsWithFood, rulesRes || [], {
      cookingStyle,
      mealTime,
      userPrakriti
    });

    // Insert meal log record into D1
    const insertLogRes = await c.env.DB.prepare(
      `INSERT INTO meal_logs (
        user_id, guest_session_id, image_key, meal_type, cooking_style, scan_mode,
        total_calories, total_protein_g, total_carbs_g, total_fat_g,
        net_virya_score, net_vata_delta, net_pitta_delta, net_kapha_delta,
        viruddha_alerts_json, ai_summary, personal_alignment_score, ritu_season, notes, logged_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
    )
      .bind(
        identity.userId,
        identity.userId ? null : identity.guestSessionId,
        imageKey,
        mealType,
        cookingStyle,
        scanMode,
        analysis.total_calories,
        analysis.total_protein_g,
        analysis.total_carbs_g,
        analysis.total_fat_g,
        analysis.net_virya_score,
        analysis.dosha_impact.vata.delta,
        analysis.dosha_impact.pitta.delta,
        analysis.dosha_impact.kapha.delta,
        JSON.stringify(analysis.viruddha_alerts),
        analysis.personal_insight || 'Meal logged successfully',
        analysis.personal_alignment_score || 80,
        'hemanta',
        notes
      )
      .run();

    const mealId = insertLogRes.meta.last_row_id;

    // Insert meal items in batch
    for (const item of itemsWithFood) {
      await c.env.DB.prepare(
        `INSERT INTO meal_items (
          meal_log_id, food_id, detected_name, unit_label, quantity,
          calories_kcal, virya, vata_effect, pitta_effect, kapha_effect
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          mealId,
          item.food.id < 9000 ? item.food.id : null,
          item.food.name,
          item.food.default_unit,
          item.quantity,
          item.food.calories_kcal * item.quantity,
          item.food.virya,
          item.food.vata_effect,
          item.food.pitta_effect,
          item.food.kapha_effect
        )
        .run();
    }

    // Recalculate avatar state automatically
    const avatarState = await recalculateAvatarState(c.env.DB, identity);

    return c.json(
      {
        ok: true,
        meal_id: mealId,
        analysis,
        avatar_state: avatarState
      },
      201
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create meal log';
    return c.json({ error: message }, 500);
  }
}

export async function handleGetMeals(c: Context<{ Bindings: Env }>) {
  try {
    const identity = await getAuthIdentity(c);

    let query = `SELECT * FROM meal_logs WHERE user_id = ? ORDER BY logged_at DESC LIMIT 30`;
    let param: any = identity.userId;

    if (!identity.userId) {
      query = `SELECT * FROM meal_logs WHERE guest_session_id = ? ORDER BY logged_at DESC LIMIT 30`;
      param = identity.guestSessionId;
    }

    const { results: logs } = await c.env.DB.prepare(query).bind(param).all<any>();

    const mealsWithItems = [];
    for (const log of logs || []) {
      const { results: items } = await c.env.DB.prepare(
        'SELECT * FROM meal_items WHERE meal_log_id = ?'
      ).bind(log.id).all<any>();

      mealsWithItems.push({
        ...log,
        viruddha_alerts: JSON.parse(log.viruddha_alerts_json || '[]'),
        items: items || []
      });
    }

    return c.json(mealsWithItems);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load meals';
    return c.json({ error: message }, 500);
  }
}

export async function handleDeleteMeal(c: Context<{ Bindings: Env }>) {
  try {
    const paramId = c.req.param('id') || '';
    const mealId = parseInt(paramId, 10);
    if (isNaN(mealId)) return c.json({ error: 'Invalid meal ID' }, 400);

    const identity = await getAuthIdentity(c);

    let checkQuery = 'SELECT id FROM meal_logs WHERE id = ? AND user_id = ?';
    let checkParam: any = identity.userId;

    if (!identity.userId) {
      checkQuery = 'SELECT id FROM meal_logs WHERE id = ? AND guest_session_id = ?';
      checkParam = identity.guestSessionId;
    }

    const existing = await c.env.DB.prepare(checkQuery).bind(mealId, checkParam).first();
    if (!existing) {
      return c.json({ error: 'Meal not found or not owned by you' }, 404);
    }

    await c.env.DB.prepare('DELETE FROM meal_logs WHERE id = ?').bind(mealId).run();

    // Recalculate avatar state
    const avatarState = await recalculateAvatarState(c.env.DB, identity);

    return c.json({ ok: true, deleted_id: mealId, avatar_state: avatarState });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete meal';
    return c.json({ error: message }, 500);
  }
}
