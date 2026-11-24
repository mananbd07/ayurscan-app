import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Flame,
  Mic,
  Activity,
  Calendar,
  Zap,
  ArrowRight
} from 'lucide-react';
import type { NavTab } from '../components/BottomNav';
import type { ScanFoodResponse, AvatarStateRecord, FoodItem } from '../types';
import { FoodScanner } from '../components/FoodScanner';
import { ScanResultModal } from '../components/ScanResultModal';
import { AyurAvatar } from '../components/AyurAvatar';
import { VoiceLogModal } from '../components/VoiceLogModal';
import { getTodayDashboard } from '../lib/api';

interface HomePageProps {
  onNavigate: (tab: NavTab) => void;
  foodCount: number | null;
  allFoods: FoodItem[];
  avatarState?: AvatarStateRecord | null;
  onAvatarUpdated?: (newAvatar: AvatarStateRecord) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  foodCount,
  allFoods,
  avatarState,
  onAvatarUpdated
}) => {
  const [scanResult, setScanResult] = useState<ScanFoodResponse | null>(null);
  const [showVoiceModal, setShowVoiceModal] = useState<boolean>(false);
  const [dashboard, setDashboard] = useState<any>(null);

  useEffect(() => {
    let active = true;
    getTodayDashboard()
      .then((data) => {
        if (active) setDashboard(data);
      })
      .catch((err) => console.warn('Dashboard fetch error:', err));
    return () => {
      active = false;
    };
  }, []);

  const todayCalories = dashboard?.today_calories ?? 0;
  const targetCalories = dashboard?.target_calories ?? 2000;
  const agniScore = dashboard?.agni_score ?? 80;
  const ritu = dashboard?.ritu;

  const calProgress = Math.min(100, Math.round((todayCalories / targetCalories) * 100));

  return (
    <div className="space-y-3.5 pb-28 pt-2">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#2F5D50] to-[#1B3830] text-[#FAF6F0] rounded-3xl p-4 shadow-sm relative overflow-hidden">
        <div className="absolute right-[-20px] bottom-[-20px] w-32 h-32 rounded-full bg-white/5 pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center gap-1.5 text-[10px] text-[#D96B27] font-bold tracking-wider uppercase">
            <Sparkles size={13} />
            <span>Ayurvedic Ahara Intelligence</span>
          </div>
          <h2 className="text-xl font-bold mt-1 text-[#FAF6F0]">
            Balance Your Agni & Doshas
          </h2>
          <p className="text-xs text-[#FAF6F0]/80 mt-1 leading-relaxed">
            Scan Indian meals or packaged snacks to decode thermal virya, doshic balance, and prevent Viruddha Ahara food clashes.
          </p>
        </div>
      </div>

      {/* Indian Ritu Season Context Banner */}
      {ritu && (
        <div className="bg-white rounded-2xl p-3 border border-[#1B3830]/10 shadow-xs flex items-center justify-between text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FAF6F0] text-[#2F5D50] flex items-center justify-center font-bold">
              <Calendar size={16} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <strong className="text-[#1B3830] font-bold">{ritu.hindi_name}</strong>
                {ritu.temp_celsius !== null && (
                  <span className="text-[10px] bg-[#FAF6F0] text-[#2F5D50] px-1.5 py-0.2 rounded font-semibold">
                    {ritu.temp_celsius}°C ({ritu.city})
                  </span>
                )}
              </div>
              <p className="text-[10px] text-[#1B3830]/70 line-clamp-1">{ritu.practical_tip}</p>
            </div>
          </div>
        </div>
      )}

      {/* Personalized AI Avatar Hero Card (Task 3) */}
      <AyurAvatar
        thermalAura={avatarState?.thermal_aura || 'balanced'}
        shortTermMood={avatarState?.short_term_mood || 'balanced'}
        ojasScore={avatarState?.ojas_score ?? 72}
        physiqueIndex={avatarState?.long_term_physique_index ?? 0}
        healthyStreakDays={avatarState?.healthy_streak_days ?? 0}
        statusNarrative={avatarState?.status_narrative}
        onRetakeQuiz={() => onNavigate('profile')}
      />

      {/* Today's Calories & Agni Meter Bar (Task 4) */}
      <div className="bg-white rounded-2xl p-3.5 border border-[#1B3830]/10 shadow-xs space-y-2">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 font-bold text-[#1B3830]">
            <Zap size={14} className="text-[#D96B27]" />
            <span>Today&apos;s Agni & Calorie Balance</span>
          </div>
          <span className="text-[11px] font-bold text-[#2F5D50]">
            Agni Score: {agniScore}/100
          </span>
        </div>

        <div>
          <div className="flex justify-between text-[11px] text-[#1B3830]/70 mb-1">
            <span>
              Consumed: <strong>{todayCalories} kcal</strong>
            </span>
            <span>Target: {targetCalories} kcal</span>
          </div>
          <div className="w-full bg-[#FAF6F0] h-2.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                calProgress > 110 ? 'bg-[#D96B27]' : 'bg-[#2F5D50]'
              }`}
              style={{ width: `${calProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quick Voice Log CTA Button (Task 4) */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setShowVoiceModal(true)}
          className="flex-1 py-3 px-4 bg-[#D96B27] hover:bg-[#C25A1D] text-white font-bold text-xs rounded-2xl shadow-md flex items-center justify-center gap-2 active:scale-98 transition-all"
        >
          <Mic size={16} />
          <span>Speak / Type Meal (Hinglish)</span>
        </button>

        <button
          onClick={() => onNavigate('foods')}
          className="py-3 px-4 bg-white hover:bg-[#FAF6F0] text-[#2F5D50] border border-[#2F5D50]/20 font-bold text-xs rounded-2xl shadow-xs"
        >
          Thali Builder
        </button>
      </div>

      {/* Real Live Food Scanner (Task 2) */}
      <FoodScanner onScanComplete={(res) => setScanResult(res)} />

      {/* Interactive Scan Result Modal */}
      {scanResult && (
        <ScanResultModal
          scanResult={scanResult}
          allFoods={allFoods}
          onClose={() => setScanResult(null)}
          onMealLogged={(newAvatar) => {
            if (onAvatarUpdated) onAvatarUpdated(newAvatar);
            getTodayDashboard().then((d) => setDashboard(d));
          }}
        />
      )}

      {/* Voice Log Modal */}
      {showVoiceModal && (
        <VoiceLogModal
          onClose={() => setShowVoiceModal(false)}
          onVoiceScanComplete={(res) => setScanResult(res)}
        />
      )}
    </div>
  );
};
