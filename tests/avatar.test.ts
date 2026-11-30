import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { recalculateAvatarState, getAvatarState } from '../src/lib/avatar';
import type { AuthIdentity, AvatarStateRecord, MealLogRecord, UserRecord } from '../src/types';

function makeMealLog(overrides: Partial<MealLogRecord> = {}): MealLogRecord {
  return {
    id: 1,
    user_id: 1,
    guest_session_id: null,
    image_key: null,
    meal_type: 'lunch',
    cooking_style: 'home',
    scan_mode: 'manual',
    total_calories: 650,
    total_protein_g: 22,
    total_carbs_g: 80,
    total_fat_g: 18,
    net_virya_score: 0,
    net_vata_delta: 0,
    net_pitta_delta: 0,
    net_kapha_delta: 0,
    viruddha_alerts_json: '[]',
    ai_summary: null,
    personal_alignment_score: 85,
    ritu_season: 'vasanta',
    notes: '',
    logged_at: '2026-11-30 12:00:00',
    ...overrides
  };
}

function makeUserIdentity(dailyCalorieTarget = 2000): AuthIdentity {
  const user: UserRecord = {
    id: 42,
    name: 'Test User',
    email: 'test@example.com',
    prakriti_primary: 'balanced',
    prakriti_secondary: null,
    vata_score: 33,
    pitta_score: 34,
    kapha_score: 33,
    daily_calorie_target: dailyCalorieTarget,
    city: 'Jaipur',
    created_at: '2026-11-01 00:00:00'
  };
  return { userId: 42, user, guestSessionId: 'guest_abc', isGuest: false };
}

function createMockAvatarDb(
  recentLogs: MealLogRecord[],
  monthlyLogs: MealLogRecord[],
  existingState: AvatarStateRecord | null = null
) {
  const upserts: unknown[][] = [];

  const db = {
    prepare: (sql: string) => {
      const boundStatement = (params: unknown[]) => ({
        all: async () => {
          if (sql.includes("'-2 days'")) {
            return { results: recentLogs, success: true, meta: {} };
          }
          if (sql.includes("'-30 days'")) {
            return { results: monthlyLogs, success: true, meta: {} };
          }
          return { results: [], success: true, meta: {} };
        },
        first: async () => {
          if (sql.includes('FROM avatar_state')) {
            return existingState;
          }
          return null;
        },
        run: async () => {
          if (sql.includes('INSERT INTO avatar_state')) {
            upserts.push(params);
          }
          return { success: true, meta: { changes: 1 } };
        }
      });

      return {
        bind: (...params: unknown[]) => boundStatement(params)
      };
    }
  } as unknown as D1Database;

  return { db, upserts };
}

describe('Dual-Window AI Avatar State Machine', () => {
  it('transitions across cool, balanced, warm, and hot thermal auras over 48h window', async () => {
    const id = makeUserIdentity();

    const cool = await recalculateAvatarState(
      createMockAvatarDb([makeMealLog({ net_virya_score: -3, net_pitta_delta: 0 })], []).db,
      id
    );
    assert.equal(cool.thermal_aura, 'cool');

    const balanced = await recalculateAvatarState(
      createMockAvatarDb([makeMealLog({ net_virya_score: 1, net_pitta_delta: 1 })], []).db,
      id
    );
    assert.equal(balanced.thermal_aura, 'balanced');

    const warm = await recalculateAvatarState(
      createMockAvatarDb([makeMealLog({ net_virya_score: 3, net_pitta_delta: 2 })], []).db,
      id
    );
    assert.equal(warm.heat_load_48h, 4);
    assert.equal(warm.thermal_aura, 'warm');

    const hot = await recalculateAvatarState(
      createMockAvatarDb([makeMealLog({ net_virya_score: 5, net_pitta_delta: 4 })], []).db,
      id
    );
    assert.equal(hot.heat_load_48h, 7);
    assert.equal(hot.thermal_aura, 'hot');
  });

  it('triggers distinct mood states (radiant, warm_agitated, sluggish_heavy, dry_restless, balanced)', async () => {
    const id = makeUserIdentity();

    const warmAgitated = await recalculateAvatarState(
      createMockAvatarDb([makeMealLog({ net_virya_score: 4, net_pitta_delta: 4 })], []).db,
      id
    );
    assert.equal(warmAgitated.short_term_mood, 'warm_agitated');

    const sluggishHeavy = await recalculateAvatarState(
      createMockAvatarDb([makeMealLog({ net_kapha_delta: 5, net_virya_score: 0 })], []).db,
      id
    );
    assert.equal(sluggishHeavy.short_term_mood, 'sluggish_heavy');

    const dryRestless = await recalculateAvatarState(
      createMockAvatarDb([makeMealLog({ net_vata_delta: 4.5, net_virya_score: 0 })], []).db,
      id
    );
    assert.equal(dryRestless.short_term_mood, 'dry_restless');

    const balancedBasic = await recalculateAvatarState(
      createMockAvatarDb([makeMealLog({ cooking_style: 'restaurant_ghee', net_virya_score: 1 })], []).db,
      id
    );
    assert.equal(balancedBasic.short_term_mood, 'balanced');

    const homeMeals = [makeMealLog({ id: 1 }), makeMealLog({ id: 2 }), makeMealLog({ id: 3 })];
    const radiant = await recalculateAvatarState(createMockAvatarDb(homeMeals, homeMeals).db, id);
    assert.equal(radiant.short_term_mood, 'radiant');
    assert.ok(radiant.ojas_score >= 80);
  });

  it('clamps ojas_score strictly within [0, 100] under extreme penalties and bonuses', async () => {
    const id = makeUserIdentity();

    const extremePenaltyLogs = [
      makeMealLog({
        cooking_style: 'restaurant_ghee',
        net_virya_score: 10,
        net_pitta_delta: 8,
        viruddha_alerts_json: JSON.stringify(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'])
      })
    ];
    const lowOjas = await recalculateAvatarState(createMockAvatarDb(extremePenaltyLogs, []).db, id);
    assert.ok(lowOjas.ojas_score >= 0 && lowOjas.ojas_score <= 100);
    assert.equal(lowOjas.ojas_score, 10);

    const thirtyHomeDays: MealLogRecord[] = [];
    const tenRecentHome: MealLogRecord[] = [];
    for (let d = 1; d <= 30; d++) {
      const dayStr = `2026-11-${String(d).padStart(2, '0')} 13:00:00`;
      const log = makeMealLog({ id: d, total_calories: 2000, logged_at: dayStr });
      thirtyHomeDays.push(log);
      if (d > 20) tenRecentHome.push(log);
    }
    const maxOjas = await recalculateAvatarState(
      createMockAvatarDb(tenRecentHome, thirtyHomeDays).db,
      id
    );
    assert.ok(maxOjas.ojas_score >= 0 && maxOjas.ojas_score <= 100);
    assert.equal(maxOjas.ojas_score, 100);
  });

  it('clamps long_term_physique_index strictly within [-10, +10] across sustained surplus and deficit', async () => {
    const id = makeUserIdentity(2000);

    const surplusLogs: MealLogRecord[] = [];
    for (let d = 1; d <= 25; d++) {
      surplusLogs.push(
        makeMealLog({
          id: d,
          total_calories: 2700,
          logged_at: `2026-11-${String(d).padStart(2, '0')} 13:00:00`
        })
      );
    }
    const highSurplus = await recalculateAvatarState(createMockAvatarDb([], surplusLogs).db, id);
    assert.equal(highSurplus.long_term_physique_index, 10);
    assert.equal(highSurplus.healthy_streak_days, 0);

    const deficitLogs: MealLogRecord[] = [];
    for (let d = 1; d <= 25; d++) {
      deficitLogs.push(
        makeMealLog({
          id: d,
          total_calories: 1000,
          logged_at: `2026-11-${String(d).padStart(2, '0')} 13:00:00`
        })
      );
    }
    const deepDeficit = await recalculateAvatarState(createMockAvatarDb([], deficitLogs).db, id);
    assert.equal(deepDeficit.long_term_physique_index, -10);
  });

  it('produces distinct states and narratives for balanced streak vs sustained heavy/heating surplus', async () => {
    const id = makeUserIdentity(2000);

    const streakLogs: MealLogRecord[] = [];
    for (let d = 1; d <= 10; d++) {
      streakLogs.push(
        makeMealLog({
          id: d,
          cooking_style: 'home',
          total_calories: 1950,
          net_virya_score: 0,
          logged_at: `2026-11-${String(d).padStart(2, '0')} 13:00:00`
        })
      );
    }
    const balancedStreak = await recalculateAvatarState(
      createMockAvatarDb(streakLogs.slice(-3), streakLogs).db,
      id
    );

    const heavyRecent = [
      makeMealLog({
        id: 101,
        cooking_style: 'restaurant_ghee',
        total_calories: 2800,
        net_virya_score: 6,
        net_pitta_delta: 4,
        viruddha_alerts_json: '["VIRUDDHA_CURD_NIGHT"]',
        logged_at: '2026-11-10 21:00:00'
      })
    ];
    const heavySurplus = await recalculateAvatarState(
      createMockAvatarDb(heavyRecent, heavyRecent).db,
      id
    );

    assert.equal(balancedStreak.short_term_mood, 'radiant');
    assert.equal(balancedStreak.healthy_streak_days, 10);
    assert.equal(heavySurplus.short_term_mood, 'warm_agitated');
    assert.equal(heavySurplus.thermal_aura, 'hot');
    assert.equal(heavySurplus.healthy_streak_days, 0);
    assert.notEqual(balancedStreak.status_narrative, heavySurplus.status_narrative);
    assert.match(balancedStreak.status_narrative || '', /Ojas vitality/i);
    assert.match(heavySurplus.status_narrative || '', /Pitta heat/i);
  });

  it('supports guest sessions via getAvatarState when no stored avatar row exists', async () => {
    const guestIdentity: AuthIdentity = {
      userId: null,
      user: null,
      guestSessionId: 'guest_test_999',
      isGuest: true
    };
    const mock = createMockAvatarDb([], [], null);
    const state = await getAvatarState(mock.db, guestIdentity);

    assert.equal(state.user_id, null);
    assert.equal(state.guest_session_id, 'guest_test_999');
    assert.equal(mock.upserts.length, 1);
  });
});
