import React, { useState, useEffect } from 'react';
import {
  History,
  Share2,
  Trash2,
  AlertTriangle,
  Clock
} from 'lucide-react';
import type { MealLog, UserRecord, AvatarStateRecord } from '../types';
import { getMeals, deleteMeal, getAuthMe, getTodayDashboard, resolveImageUrl } from '../lib/api';
import { ShareCardModal } from '../components/ShareCardModal';
import { DoshaBadge } from '../components/DoshaBadge';

export const HistoryPage: React.FC = () => {
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [weeklyTrend, setWeeklyTrend] = useState<any[]>([]);
  const [user, setUser] = useState<UserRecord | null>(null);
  const [avatar, setAvatar] = useState<AvatarStateRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);

  const loadData = async () => {
    try {
      const [mealsRes, dashRes, authRes] = await Promise.all([
        getMeals().catch(() => []),
        getTodayDashboard().catch(() => null),
        getAuthMe().catch(() => null)
      ]);

      setMeals(mealsRes);
      if (dashRes?.weekly_trend) setWeeklyTrend(dashRes.weekly_trend);
      if (authRes) {
        setUser(authRes.user);
        setAvatar(authRes.avatar_state);
      }
    } catch (err) {
      console.warn('History load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (mealId: number) => {
    if (!confirm('Delete this logged meal?')) return;
    try {
      await deleteMeal(mealId);
      setMeals((prev) => prev.filter((m) => m.id !== mealId));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Delete failed';
      alert(`Could not delete meal: ${msg}`);
    }
  };

  const maxCalories = Math.max(2200, ...weeklyTrend.map((d) => d.calories || 0));

  return (
    <div className="space-y-6 pb-28 lg:pb-10 animate-fade-slide-up">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-1">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#5E7467]">
            Digestive Rhythm &amp; Virya Balance
          </span>
          <h2 className="font-serif-editorial text-3xl font-semibold text-[#17332A] mt-0.5">
            Meal History &amp; Insights
          </h2>
        </div>

        <button
          onClick={() => setShowShareModal(true)}
          className="self-start sm:self-auto px-4 py-2 bg-[#17332A] hover:bg-[#234a3e] text-[#F6F1E9] text-xs font-bold rounded-full shadow-sm flex items-center gap-1.5 active:scale-95 transition-all"
        >
          <Share2 size={14} className="text-[#C85A28]" />
          <span>Share Vitality Card</span>
        </button>
      </div>

      {/* 7-Day Editorial Bento Chart */}
      <div className="bg-white rounded-[28px] p-5 border border-[#E6DFD3] shadow-[0_8px_30px_rgb(31,45,38,0.04)] space-y-4">
        <div className="flex items-center justify-between text-xs">
          <div>
            <h3 className="font-serif-editorial text-lg font-semibold text-[#17332A]">
              7-Day Calorie &amp; Thermal Trend
            </h3>
            <p className="text-[11px] text-[#5E7467]">
              Bar color reflects daily Virya balance (Cooling · Balanced · Heating)
            </p>
          </div>
          <span className="text-[11px] font-semibold bg-[#F6F1E9] px-3 py-1 rounded-full border border-[#E6DFD3] text-[#17332A]">
            Target: {user?.daily_calorie_target || 2000} kcal
          </span>
        </div>

        {weeklyTrend.length > 0 ? (
          <div className="pt-2">
            <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-36 px-2">
              {weeklyTrend.map((item, idx) => {
                const barHeightPercent = Math.max(
                  10,
                  Math.min(100, (item.calories / maxCalories) * 100)
                );
                const barColor =
                  item.dominant_virya === 'ushna'
                    ? 'bg-[#C85A28]'
                    : item.dominant_virya === 'sheeta'
                    ? 'bg-[#1F6E7A]'
                    : 'bg-[#17332A]';

                return (
                  <div key={idx} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-bold text-[#5E7467]">
                      {item.calories > 0 ? item.calories : ''}
                    </span>
                    <div
                      className={`w-full max-w-[36px] rounded-t-xl transition-all duration-300 ${barColor}`}
                      style={{ height: `${barHeightPercent}%` }}
                      title={`${item.date}: ${item.calories} kcal, Virya: ${item.net_virya}`}
                    />
                    <span className="text-[11px] font-semibold text-[#17332A]/75">
                      {item.day_label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-center gap-5 text-[11px] font-medium pt-4 mt-3 border-t border-[#E6DFD3]/70 text-[#5E7467]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#C85A28]" />
                <span>Ushna (Heating)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1F6E7A]" />
                <span>Sheeta (Cooling)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#17332A]" />
                <span>Balanced</span>
              </span>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-xs text-[#5E7467]">
            Log your first meal to unlock the 7-day trend chart.
          </div>
        )}
      </div>

      {/* Chronological Timeline Meal Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-serif-editorial text-xl font-semibold text-[#17332A]">
            Logged Meals ({meals.length})
          </h3>
        </div>

        {loading ? (
          <div className="text-center py-12 text-xs text-[#5E7467]">
            Loading meal timeline...
          </div>
        ) : meals.length === 0 ? (
          <div className="bg-white rounded-[28px] p-10 text-center border border-[#E6DFD3] space-y-2.5 shadow-[0_8px_30px_rgb(31,45,38,0.03)]">
            <div className="w-12 h-12 rounded-full bg-[#F6F1E9] text-[#5E7467] flex items-center justify-center mx-auto">
              <Clock size={22} />
            </div>
            <h4 className="font-serif-editorial text-base font-semibold text-[#17332A]">
              No Meals Logged Yet
            </h4>
            <p className="text-xs text-[#5E7467] max-w-sm mx-auto">
              Scan an Indian meal or use the Hinglish Voice Logger on Home to track your Agni fire and Dosha balance.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {meals.map((meal) => {
              const dateFormatted = new Date(meal.logged_at).toLocaleString('en-IN', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              });
              const thumbUrl = resolveImageUrl(meal.image_key ? `/images/${meal.image_key}` : null);

              return (
                <div
                  key={meal.id}
                  className="bg-white rounded-[24px] p-4 border border-[#E6DFD3] shadow-[0_6px_22px_rgb(31,45,38,0.03)] hover:border-[#17332A]/25 transition-all flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-start gap-3">
                    {thumbUrl && (
                      <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#E6DFD3] shrink-0 bg-[#F6F1E9]">
                        <img
                          src={thumbUrl}
                          alt="Meal thumbnail"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-[#17332A] capitalize">
                              {meal.meal_type}
                            </span>
                            <span className="text-[11px] text-[#5E7467]">· {dateFormatted}</span>
                            {meal.cooking_style === 'restaurant_ghee' && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FDF6E7] text-[#9E6E1B]">
                                Extra Ghee
                              </span>
                            )}
                          </div>
                          <span className="font-serif-editorial text-xl font-semibold text-[#C85A28] block mt-0.5">
                            {meal.total_calories} kcal
                          </span>
                        </div>

                        <button
                          onClick={() => handleDelete(meal.id)}
                          className="text-[#5E7467] hover:text-[#C85A28] p-1.5 rounded-full hover:bg-[#FCF0EB] transition-colors shrink-0"
                          title="Delete meal"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Dishes */}
                  <div className="flex flex-wrap gap-1.5">
                    {meal.items && meal.items.length > 0 ? (
                      meal.items.map((it, idx) => (
                        <span
                          key={idx}
                          className="bg-[#F6F1E9] px-2.5 py-1 rounded-full text-[11px] font-semibold text-[#17332A] border border-[#E6DFD3]/70"
                        >
                          {it.detected_name} × {it.quantity}
                        </span>
                      ))
                    ) : (
                      <span className="italic text-xs text-[#5E7467]">Meal logged</span>
                    )}
                  </div>

                  {/* Thermal Pill, Doshas & Viruddha Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E6DFD3]/70 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-semibold px-2.5 py-0.5 rounded-full text-[10px] ${
                          meal.net_virya_score > 0
                            ? 'bg-[#FCF0EB] text-[#C85A28]'
                            : meal.net_virya_score < 0
                            ? 'bg-[#EAF4F6] text-[#1F6E7A]'
                            : 'bg-[#EDF4F0] text-[#17332A]'
                        }`}
                      >
                        Virya {meal.net_virya_score > 0 ? `+${meal.net_virya_score}` : meal.net_virya_score}
                      </span>

                      <DoshaBadge dosha="Vata" effect={meal.net_vata_delta} />
                      <DoshaBadge dosha="Pitta" effect={meal.net_pitta_delta} />
                      <DoshaBadge dosha="Kapha" effect={meal.net_kapha_delta} />
                    </div>

                    {meal.viruddha_alerts && meal.viruddha_alerts.length > 0 ? (
                      <span className="text-[10px] text-[#C85A28] font-bold flex items-center gap-1">
                        <AlertTriangle size={12} />
                        <span>{meal.viruddha_alerts.length} Clash</span>
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#17332A] font-semibold">
                        ✦ Sattvic
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showShareModal && (
        <ShareCardModal
          user={user}
          avatar={avatar}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
};
