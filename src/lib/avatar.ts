import type {
  AuthIdentity,
  AvatarStateRecord,
  MealLogRecord
} from '../types';

export async function recalculateAvatarState(
  db: D1Database,
  identity: AuthIdentity
): Promise<AvatarStateRecord> {
  const isUser = !!identity.userId;
  const ownerColumn = isUser ? 'user_id' : 'guest_session_id';
  const ownerValue: any = isUser ? identity.userId : identity.guestSessionId;

  // 1. Fetch meals in last 48 hours for Short-Term Mood & Thermal Aura
  const { results: recentLogs } = await db.prepare(
    `SELECT * FROM meal_logs
     WHERE ${ownerColumn} = ?
       AND logged_at >= datetime('now', '-2 days')
     ORDER BY logged_at DESC`
  ).bind(ownerValue).all<MealLogRecord>();

  // 2. Fetch meals in last 30 days for Long-Term Physique Shift & Streaks
  const { results: monthlyLogs } = await db.prepare(
    `SELECT * FROM meal_logs
     WHERE ${ownerColumn} = ?
       AND logged_at >= datetime('now', '-30 days')
     ORDER BY logged_at ASC`
  ).bind(ownerValue).all<MealLogRecord>();

  // 3. Evaluate 48-Hour Thermal Aura & Short-Term Mood
  let sumVirya48h = 0;
  let sumPittaDelta48h = 0;
  let sumKaphaDelta48h = 0;
  let sumVataDelta48h = 0;
  let totalViruddhaClashes = 0;

  for (const log of recentLogs || []) {
    sumVirya48h += log.net_virya_score;
    sumPittaDelta48h += log.net_pitta_delta;
    sumKaphaDelta48h += log.net_kapha_delta;
    sumVataDelta48h += log.net_vata_delta;

    try {
      const alerts = JSON.parse(log.viruddha_alerts_json || '[]');
      if (Array.isArray(alerts)) totalViruddhaClashes += alerts.length;
    } catch {
      // ignore parse
    }
  }

  const heatLoad48h = Math.round((sumVirya48h + sumPittaDelta48h * 0.5) * 10) / 10;

  // Determine Thermal Aura
  let thermalAura: AvatarStateRecord['thermal_aura'] = 'balanced';
  if (heatLoad48h <= -2.5) {
    thermalAura = 'cool';
  } else if (heatLoad48h > -2.5 && heatLoad48h <= 2.5) {
    thermalAura = 'balanced';
  } else if (heatLoad48h > 2.5 && heatLoad48h <= 5.5) {
    thermalAura = 'warm';
  } else {
    thermalAura = 'hot';
  }

  // Calculate Ojas Score (0-100)
  let ojas = 72;
  // Penalties for incompatible food clashes & extreme heat
  ojas -= totalViruddhaClashes * 8;
  if (thermalAura === 'hot') ojas -= 12;
  if (thermalAura === 'cool') ojas -= 5;

  // Rewards for balanced home cooked meals
  const homeMealsCount = (recentLogs || []).filter((m) => m.cooking_style === 'home').length;
  ojas += Math.min(18, homeMealsCount * 4);

  // Determine Short-Term Mood
  let mood: AvatarStateRecord['short_term_mood'] = 'balanced';
  if (thermalAura === 'hot' || sumPittaDelta48h >= 4.0) {
    mood = 'warm_agitated';
  } else if (sumKaphaDelta48h >= 4.0 || ((recentLogs || []).length > 0 && sumVirya48h < -3)) {
    mood = 'sluggish_heavy';
  } else if (sumVataDelta48h >= 4.0) {
    mood = 'dry_restless';
  } else if (ojas >= 80 && thermalAura === 'balanced') {
    mood = 'radiant';
  } else {
    mood = 'balanced';
  }

  // 4. Calculate Rolling 14-30 Day Physique Index (-10.0 to +10.0) & Healthy Streak
  const dailyTarget = identity.user?.daily_calorie_target || 2000;
  let physiqueShift = 0;
  let healthyStreak = 0;

  // Group meals by date string YYYY-MM-DD
  const mealsByDate = new Map<string, MealLogRecord[]>();
  for (const m of monthlyLogs || []) {
    const day = m.logged_at.slice(0, 10);
    if (!mealsByDate.has(day)) mealsByDate.set(day, []);
    mealsByDate.get(day)!.push(m);
  }

  const sortedDays = Array.from(mealsByDate.keys()).sort();
  for (const day of sortedDays) {
    const dayMeals = mealsByDate.get(day)!;
    const dayCalories = dayMeals.reduce((s, m) => s + m.total_calories, 0);
    const dayRestaurantCount = dayMeals.filter((m) => m.cooking_style === 'restaurant_ghee').length;

    const calorieDiff = dayCalories - dailyTarget;
    if (calorieDiff > 400 || dayRestaurantCount >= 2) {
      physiqueShift += 0.8;
      healthyStreak = 0;
    } else if (calorieDiff < -600) {
      physiqueShift -= 0.5;
    } else {
      // Balanced healthy day
      physiqueShift = Math.max(0, physiqueShift - 0.4);
      healthyStreak += 1;
    }
  }

  ojas += Math.min(10, healthyStreak * 2);
  ojas = Math.max(10, Math.min(100, Math.round(ojas)));
  const physiqueIndex = Math.max(-10.0, Math.min(10.0, Math.round(physiqueShift * 10) / 10));

  // Construct short human status narrative
  let narrative = 'Your Agni is steady and Doshas are harmonious.';
  if (mood === 'warm_agitated') {
    narrative = 'Internal Pitta heat is elevated from rich or spicy dishes. Hydrate with cooling cumin buttermilk.';
  } else if (mood === 'sluggish_heavy') {
    narrative = 'Kapha heaviness detected from dense or nighttime meals. Stimulate digestion with ginger and black pepper.';
  } else if (mood === 'dry_restless') {
    narrative = 'Vata dryness is active. Ground your system with warm lentil soup and pure cow ghee.';
  } else if (mood === 'radiant') {
    narrative = 'High Ojas vitality! Your digestive fire is glowing and completely balanced.';
  }

  // 5. Upsert avatar_state in D1
  const now = new Date().toISOString();
  if (isUser) {
    await db.prepare(
      `INSERT INTO avatar_state (
        user_id, guest_session_id, short_term_mood, thermal_aura,
        heat_load_48h, ojas_score, long_term_physique_index, healthy_streak_days, updated_at
      ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET
        short_term_mood = excluded.short_term_mood,
        thermal_aura = excluded.thermal_aura,
        heat_load_48h = excluded.heat_load_48h,
        ojas_score = excluded.ojas_score,
        long_term_physique_index = excluded.long_term_physique_index,
        healthy_streak_days = excluded.healthy_streak_days,
        updated_at = datetime('now')`
    )
      .bind(
        identity.userId,
        mood,
        thermalAura,
        heatLoad48h,
        ojas,
        physiqueIndex,
        healthyStreak
      )
      .run();
  } else {
    await db.prepare(
      `INSERT INTO avatar_state (
        user_id, guest_session_id, short_term_mood, thermal_aura,
        heat_load_48h, ojas_score, long_term_physique_index, healthy_streak_days, updated_at
      ) VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(guest_session_id) DO UPDATE SET
        short_term_mood = excluded.short_term_mood,
        thermal_aura = excluded.thermal_aura,
        heat_load_48h = excluded.heat_load_48h,
        ojas_score = excluded.ojas_score,
        long_term_physique_index = excluded.long_term_physique_index,
        healthy_streak_days = excluded.healthy_streak_days,
        updated_at = datetime('now')`
    )
      .bind(
        identity.guestSessionId,
        mood,
        thermalAura,
        heatLoad48h,
        ojas,
        physiqueIndex,
        healthyStreak
      )
      .run();
  }

  return {
    user_id: identity.userId,
    guest_session_id: identity.userId ? null : identity.guestSessionId,
    short_term_mood: mood,
    thermal_aura: thermalAura,
    heat_load_48h: heatLoad48h,
    ojas_score: ojas,
    long_term_physique_index: physiqueIndex,
    healthy_streak_days: healthyStreak,
    updated_at: now,
    status_narrative: narrative
  };
}

export async function getAvatarState(
  db: D1Database,
  identity: AuthIdentity
): Promise<AvatarStateRecord> {
  const isUser = !!identity.userId;
  const ownerColumn = isUser ? 'user_id' : 'guest_session_id';
  const ownerValue: any = isUser ? identity.userId : identity.guestSessionId;

  const row = await db.prepare(
    `SELECT * FROM avatar_state WHERE ${ownerColumn} = ? LIMIT 1`
  ).bind(ownerValue).first<AvatarStateRecord>();

  if (row) {
    let narrative = 'Your Agni is steady and Doshas are harmonious.';
    if (row.short_term_mood === 'warm_agitated') {
      narrative = 'Internal Pitta heat is elevated. Hydrate with cooling cumin buttermilk.';
    } else if (row.short_term_mood === 'sluggish_heavy') {
      narrative = 'Kapha heaviness detected. Kindle digestive fire with warm ginger water.';
    } else if (row.short_term_mood === 'radiant') {
      narrative = 'High Ojas vitality! Your digestive fire is glowing and completely balanced.';
    }
    return { ...row, status_narrative: narrative };
  }

  // If no record exists yet, calculate fresh state
  return recalculateAvatarState(db, identity);
}
