import type { Context } from 'hono';
import type { Env, IncompatibleRuleRow, MealLogRecord } from '../types';
import { parseVoiceTranscript } from '../lib/voice';
import { matchVisionItemsToD1 } from '../lib/vision';
import { analyzePlate } from '../lib/ayurveda';
import { getAuthIdentity } from '../lib/auth';
import { getRituContext } from '../lib/ritu';

export async function handleVoiceLog(c: Context<{ Bindings: Env }>) {
  try {
    const rawText = (await c.req.text()).replace(/^\uFEFF/, '').trim();
    const body = JSON.parse(rawText) as {
      transcript: string;
      meal_type?: 'breakfast' | 'lunch' | 'snack' | 'dinner';
      cooking_style?: 'home' | 'restaurant_ghee';
    };

    const transcript = (body.transcript || '').trim();
    if (!transcript) {
      return c.json({ error: 'Transcript is required' }, 400);
    }

    // Step 1: Parse Hinglish / English voice transcript
    const parsedVoice = await parseVoiceTranscript(transcript, c.env.DB, c.env);

    // Step 2: Match detected items against D1 database
    const matchedItems = await matchVisionItemsToD1(c.env.DB, parsedVoice.items);

    // Step 3: Fetch rules and compute plate analysis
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

    const cookingStyle = body.cooking_style || parsedVoice.cooking_style;
    const mealTime = body.meal_type === 'dinner' ? 'dinner' : body.meal_type === 'breakfast' ? 'morning' : 'afternoon';

    const analysis = analyzePlate(matchedItems, rules || [], {
      cookingStyle,
      mealTime,
      userPrakriti
    });

    return c.json({
      ok: true,
      vision_mode: 'voice_parsed',
      requires_api_key_for_live_ai: false,
      image_key: null,
      image_url: null,
      scan_mode: 'voice',
      plate_notes: `Voice logged: "${transcript}"`,
      detected_items: parsedVoice.items,
      label_audit: null,
      analysis
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Voice logging failed';
    return c.json({ error: msg }, 500);
  }
}

export async function handleGetTodayDashboard(c: Context<{ Bindings: Env }>) {
  try {
    const identity = await getAuthIdentity(c);
    const ownerCol = identity.userId ? 'user_id' : 'guest_session_id';
    const ownerVal: any = identity.userId ? identity.userId : identity.guestSessionId;

    // 1. Fetch today's meals (UTC / IST day)
    const { results: todayMeals } = await c.env.DB.prepare(
      `SELECT * FROM meal_logs
       WHERE ${ownerCol} = ?
         AND date(logged_at) = date('now')
       ORDER BY logged_at ASC`
    ).bind(ownerVal).all<MealLogRecord>();

    // 2. Fetch past 7 days meals for weekly trend
    const { results: weekMeals } = await c.env.DB.prepare(
      `SELECT * FROM meal_logs
       WHERE ${ownerCol} = ?
         AND logged_at >= datetime('now', '-7 days')
       ORDER BY logged_at ASC`
    ).bind(ownerVal).all<MealLogRecord>();

    // 3. Compute today's totals
    let todayCalories = 0;
    let todayProtein = 0;
    let todayCarbs = 0;
    let todayFat = 0;
    let todayVirya = 0;
    let todayViruddhaClashes = 0;

    for (const m of todayMeals || []) {
      todayCalories += m.total_calories;
      todayProtein += m.total_protein_g;
      todayCarbs += m.total_carbs_g;
      todayFat += m.total_fat_g;
      todayVirya += m.net_virya_score;

      try {
        const alerts = JSON.parse(m.viruddha_alerts_json || '[]');
        if (Array.isArray(alerts)) todayViruddhaClashes += alerts.length;
      } catch {
        // ignore
      }
    }

    const targetCalories = identity.user?.daily_calorie_target || 2000;

    // 4. Calculate Daily Agni (Digestive Fire) Score (0 - 100)
    let agniScore = 80;
    // Meal count & spacing penalty / reward
    const count = (todayMeals || []).length;
    if (count >= 2 && count <= 4) agniScore += 10;
    if (count > 5) agniScore -= 10;

    // Viruddha Ahara penalty
    agniScore -= todayViruddhaClashes * 12;

    // Calorie overload penalty
    if (todayCalories > targetCalories + 500) agniScore -= 15;

    // Night heavy meal check
    const lateDinner = (todayMeals || []).find((m) => m.meal_type === 'dinner' && m.total_calories > 800);
    if (lateDinner) agniScore -= 10;

    agniScore = Math.max(20, Math.min(100, Math.round(agniScore)));

    // 5. Build 7-day trend array
    const trendMap = new Map<string, { calories: number; net_virya: number; count: number }>();

    // Seed 7 days back
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStr = d.toISOString().slice(0, 10);
      trendMap.set(dayStr, { calories: 0, net_virya: 0, count: 0 });
    }

    for (const m of weekMeals || []) {
      const dayStr = m.logged_at.slice(0, 10);
      if (trendMap.has(dayStr)) {
        const item = trendMap.get(dayStr)!;
        item.calories += m.total_calories;
        item.net_virya += m.net_virya_score;
        item.count += 1;
      }
    }

    const weeklyTrend = Array.from(trendMap.entries()).map(([date, data]) => {
      const viryaAvg = data.count > 0 ? data.net_virya / data.count : 0;
      return {
        date,
        day_label: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
        calories: Math.round(data.calories),
        net_virya: Math.round(viryaAvg * 10) / 10,
        meal_count: data.count,
        dominant_virya: viryaAvg >= 1.5 ? 'ushna' : viryaAvg <= -1.5 ? 'sheeta' : 'neutral'
      };
    });

    // 6. Get Ritu seasonal context
    const ritu = await getRituContext(identity.user?.city || 'Jaipur');

    return c.json({
      today_calories: Math.round(todayCalories * 10) / 10,
      target_calories: targetCalories,
      today_macros: {
        protein_g: Math.round(todayProtein * 10) / 10,
        carbs_g: Math.round(todayCarbs * 10) / 10,
        fat_g: Math.round(todayFat * 10) / 10
      },
      agni_score: agniScore,
      today_net_virya: (todayMeals || []).length > 0 ? Math.round((todayVirya / (todayMeals || []).length) * 10) / 10 : 0,
      ritu,
      today_meals_count: (todayMeals || []).length,
      weekly_trend: weeklyTrend
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to fetch dashboard data';
    return c.json({ error: msg }, 500);
  }
}
