import React, { useState, useEffect } from 'react';
import {
  History,
  Flame,
  Calendar,
  Share2,
  Trash2,
  AlertTriangle,
  Clock,
  Sparkles
} from 'lucide-react';
import type { MealLog, UserRecord, AvatarStateRecord } from '../types';
import { getMeals, deleteMeal, getAuthMe, getTodayDashboard } from '../lib/api';
import { ViryaPill } from '../components/ViryaPill';
import { ShareCardModal } from '../components/ShareCardModal';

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

  // Find max calories in weekly trend for SVG bar normalization
  const maxCalories = Math.max(2200, ...weeklyTrend.map((d) => d.calories || 0));

  return (
    <div className="space-y-4 pb-28 pt-2">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-4 border border-[#1B3830]/10 shadow-xs flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#2F5D50]">
            <History size={16} />
            <span>Digestive Log & Trends</span>
          </div>
          <h2 className="text-base font-bold text-[#1B3830]">Meal History & Agni Meter</h2>
        </div>

        <button
          onClick={() => setShowShareModal(true)}
          className="px-3 py-1.5 bg-[#D96B27] hover:bg-[#C25A1D] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 active:scale-95 transition-all"
        >
          <Share2 size={13} />
          <span>Share Card</span>
        </button>
      </div>

      {/* 7-Day Visual SVG Trend Bar Chart (Zero Heavy Dependencies) */}
      <div className="bg-white rounded-3xl p-4 border border-[#1B3830]/10 shadow-xs space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[#1B3830]">7-Day Calorie & Thermal Virya Trend</span>
          <span className="text-[11px] text-[#1B3830]/60">Target: ~2,000 kcal</span>
        </div>

        {weeklyTrend.length > 0 ? (
          <div className="pt-2">
            <div className="grid grid-cols-7 gap-1.5 items-end h-32 px-1">
              {weeklyTrend.map((item, idx) => {
                const barHeightPercent = Math.max(8, Math.min(100, (item.calories / maxCalories) * 100));
                const barColor =
                  item.dominant_virya === 'ushna'
                    ? 'bg-[#D96B27]'
                    : item.dominant_virya === 'sheeta'
                    ? 'bg-[#2B7A8B]'
                    : 'bg-[#2F5D50]';

                return (
                  <div key={idx} className="flex flex-col items-center gap-1 h-full justify-end">
                    <span className="text-[9px] font-semibold text-[#1B3830]/70">
                      {item.calories > 0 ? `${item.calories}` : ''}
                    </span>
                    <div
                      className={`w-full max-w-[28px] rounded-t-lg transition-all duration-300 ${barColor}`}
                      style={{ height: `${barHeightPercent}%` }}
                      title={`${item.date}: ${item.calories} kcal, Virya: ${item.net_virya}`}
                    />
                    <span className="text-[10px] font-bold text-[#1B3830]/60 mt-1">
                      {item.day_label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Legend */}
            <div className="flex items-center justify-center gap-4 text-[10px] font-medium pt-3 border-t border-[#1B3830]/5 text-[#1B3830]/75">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#D96B27]" />
                <span>Ushna (Heating)</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#2B7A8B]" />
                <span>Sheeta (Cooling)</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#2F5D50]" />
                <span>Balanced</span>
              </span>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-gray-500">
            Log your first meal to see the 7-day trend chart!
          </div>
        )}
      </div>

      {/* Chronological Meal Logs List */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold text-[#1B3830] px-1">
          Recent Meals ({meals.length})
        </h3>

        {loading ? (
          <div className="text-center py-10 text-xs text-gray-500">
            Loading your meal history...
          </div>
        ) : meals.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-[#1B3830]/10 space-y-2">
            <div className="w-12 h-12 rounded-full bg-[#FAF6F0] text-gray-400 flex items-center justify-center mx-auto">
              <Clock size={24} />
            </div>
            <h4 className="text-xs font-bold text-[#1B3830]">No Meals Logged Yet</h4>
            <p className="text-[11px] text-[#1B3830]/60 max-w-xs mx-auto">
              Use the Home screen Camera Scanner or Hinglish Voice Logger to scan your Thali and start tracking your Agni fire!
            </p>
          </div>
        ) : (
          meals.map((meal) => {
            const dateFormatted = new Date(meal.logged_at).toLocaleString('en-IN', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            });

            return (
              <div
                key={meal.id}
                className="bg-white rounded-3xl p-3.5 border border-[#1B3830]/10 shadow-xs space-y-2 hover:border-[#2F5D50]/30 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#1B3830] capitalize">
                        {meal.meal_type}
                      </span>
                      <span className="text-[10px] text-gray-500">• {dateFormatted}</span>
                      {meal.cooking_style === 'restaurant_ghee' && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">
                          Extra Ghee
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-extrabold text-[#D96B27]">
                      {meal.total_calories} kcal
                    </span>
                  </div>

                  <button
                    onClick={() => handleDelete(meal.id)}
                    className="text-gray-400 hover:text-red-600 p-1 rounded-lg transition-colors"
                    title="Delete meal"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                {/* Items Breakdown list */}
                <div className="text-xs text-[#1B3830]/80 flex flex-wrap gap-1">
                  {meal.items && meal.items.length > 0 ? (
                    meal.items.map((it, idx) => (
                      <span
                        key={idx}
                        className="bg-[#FAF6F0] px-2 py-0.5 rounded-lg text-[11px] font-medium"
                      >
                        {it.detected_name} × {it.quantity}
                      </span>
                    ))
                  ) : (
                    <span className="italic text-gray-400">Meal logged</span>
                  )}
                </div>

                {/* Virya & Dosha Footer */}
                <div className="flex items-center justify-between pt-1 border-t border-[#1B3830]/5 text-[11px]">
                  <span
                    className={`font-semibold px-2 py-0.5 rounded-full text-[10px] ${
                      meal.net_virya_score > 0
                        ? 'bg-red-50 text-[#D96B27]'
                        : meal.net_virya_score < 0
                        ? 'bg-teal-50 text-[#2B7A8B]'
                        : 'bg-emerald-50 text-[#2F5D50]'
                    }`}
                  >
                    Virya: {meal.net_virya_score > 0 ? `+${meal.net_virya_score}` : meal.net_virya_score}
                  </span>

                  {meal.viruddha_alerts && meal.viruddha_alerts.length > 0 ? (
                    <span className="text-[10px] text-red-600 font-bold flex items-center gap-1">
                      <AlertTriangle size={12} />
                      <span>{meal.viruddha_alerts.length} Incompatibility</span>
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#2F5D50] font-semibold">
                      ✦ Sattvic Harmony
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Shareable Card Modal */}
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
