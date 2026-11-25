import React, { useState, useEffect } from 'react';
import {
  Flame,
  Calendar,
  Share2,
  Sparkles,
  UtensilsCrossed
} from 'lucide-react';
import type { NavTab } from '../components/BottomNav';
import type { ScanFoodResponse, AvatarStateRecord, FoodItem, UserRecord } from '../types';
import { FoodScanner } from '../components/FoodScanner';
import { ScanResultModal } from '../components/ScanResultModal';
import { AyurAvatar } from '../components/AyurAvatar';
import { VoiceLogModal } from '../components/VoiceLogModal';
import { ShareCardModal } from '../components/ShareCardModal';
import { getTodayDashboard } from '../lib/api';

interface HomePageProps {
  onNavigate: (tab: NavTab) => void;
  foodCount: number | null;
  allFoods: FoodItem[];
  user: UserRecord | null;
  avatarState?: AvatarStateRecord | null;
  onAvatarUpdated?: (newAvatar: AvatarStateRecord) => void;
  scannerSectionRef?: React.RefObject<HTMLDivElement>;
}

function getISTGreeting(): { greeting: string; subtitle: string } {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  const hour = ist.getUTCHours();

  if (hour >= 5 && hour < 12) {
    return { greeting: 'Shubh Prabhat', subtitle: 'Morning Kapha awakening · Gentle warm nourishment' };
  }
  if (hour >= 12 && hour < 17) {
    return { greeting: 'Shubh Madhyahna', subtitle: 'Midday Pitta peak · Strongest digestive Agni' };
  }
  if (hour >= 17 && hour < 21) {
    return { greeting: 'Shubh Sandhya', subtitle: 'Evening Vata transition · Light, warm meals' };
  }
  return { greeting: 'Shubh Ratri', subtitle: 'Restorative night window · Avoid heavy dairy & curd' };
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  allFoods,
  user,
  avatarState,
  onAvatarUpdated,
  scannerSectionRef
}) => {
  const [scanResult, setScanResult] = useState<ScanFoodResponse | null>(null);
  const [showVoiceModal, setShowVoiceModal] = useState<boolean>(false);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [dashboard, setDashboard] = useState<any>(null);

  const refreshDashboard = () => {
    getTodayDashboard()
      .then((data) => setDashboard(data))
      .catch((err) => console.warn('Dashboard fetch error:', err));
  };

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
  const targetCalories = dashboard?.target_calories ?? user?.daily_calorie_target ?? 2000;
  const macros = dashboard?.today_macros || { protein_g: 0, carbs_g: 0, fat_g: 0 };
  const agniScore = dashboard?.agni_score ?? 80;
  const todayVirya = dashboard?.today_net_virya ?? 0;
  const ritu = dashboard?.ritu;

  const calPercent = Math.min(100, Math.round((todayCalories / Math.max(1, targetCalories)) * 100));
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - calPercent / 100);

  const viryaBarPercent = Math.max(8, Math.min(92, 50 + (todayVirya / 6) * 42));

  const { greeting, subtitle } = getISTGreeting();
  const displayName = user?.name ? user.name.split(' ')[0] : 'Explorer';

  return (
    <div className="space-y-6 pb-28 lg:pb-10 animate-fade-slide-up">
      {/* Editorial Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-1">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#5E7467]">
            {subtitle}
          </span>
          <h2 className="font-serif-editorial text-3xl sm:text-4xl font-semibold text-[#17332A] tracking-tight mt-0.5">
            {greeting}, {displayName}
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {ritu && (
            <div className="inline-flex items-center gap-2 bg-white px-3.5 py-2 rounded-full border border-[#E6DFD3] shadow-[0_4px_14px_rgb(23,51,42,0.03)] text-xs">
              <Calendar size={14} className="text-[#C85A28]" />
              <span className="font-semibold text-[#17332A]">{ritu.sanskrit_name} Ritu</span>
              {ritu.temp_celsius !== null && (
                <span className="text-[#5E7467] font-medium border-l border-[#E6DFD3] pl-2">
                  {ritu.temp_celsius}°C · {ritu.city}
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-[#FAF7F2] px-3.5 py-2 rounded-full border border-[#E6DFD3] shadow-[0_4px_14px_rgb(23,51,42,0.03)] text-xs font-semibold text-[#17332A] active:scale-95 transition-all"
          >
            <Share2 size={13} className="text-[#C85A28]" />
            <span>Share Card</span>
          </button>
        </div>
      </div>

      {/* 2-Column Desktop Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Luxury Personalized AI Avatar Stage */}
        <div className="lg:col-span-5">
          <AyurAvatar
            thermalAura={avatarState?.thermal_aura || 'balanced'}
            shortTermMood={avatarState?.short_term_mood || 'balanced'}
            ojasScore={avatarState?.ojas_score ?? 72}
            physiqueIndex={avatarState?.long_term_physique_index ?? 0}
            prakritiPrimary={user?.prakriti_primary || 'balanced'}
            userName={user?.name || 'Explorer'}
            healthyStreakDays={avatarState?.healthy_streak_days ?? 0}
            statusNarrative={avatarState?.status_narrative}
            onRetakeQuiz={() => onNavigate('profile')}
          />
        </div>

        {/* Right Column: Dark-Glass Scanner + 3-Tile Vitals Bento Row */}
        <div className="lg:col-span-7 space-y-5" ref={scannerSectionRef}>
          <FoodScanner
            onScanComplete={(res) => setScanResult(res)}
            onOpenVoice={() => setShowVoiceModal(true)}
          />

          {/* 3-Tile Vitals Bento Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Tile 1: Daily Calories Ring Card */}
            <div className="bg-white rounded-[28px] p-4 border border-[#E6DFD3] shadow-[0_8px_30px_rgb(31,45,38,0.04)] flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5E7467]">
                  Daily Energy
                </span>
                <span className="text-[10px] font-bold text-[#17332A] bg-[#F6F1E9] px-2 py-0.5 rounded-full">
                  {calPercent}%
                </span>
              </div>

              <div className="flex items-center gap-3">
                <svg viewBox="0 0 64 64" className="w-15 h-15 shrink-0">
                  <circle
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke="#F0E9DC"
                    strokeWidth="6"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke={calPercent > 105 ? '#C85A28' : '#17332A'}
                    strokeWidth="6"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                    transform="rotate(-90 32 32)"
                    className="transition-all duration-500"
                  />
                </svg>

                <div>
                  <div className="font-serif-editorial text-2xl font-semibold text-[#17332A] leading-none">
                    {Math.round(todayCalories)}
                  </div>
                  <span className="text-[11px] text-[#5E7467] font-medium">
                    / {targetCalories} kcal
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1 pt-2 border-t border-[#E6DFD3]/70 text-center text-[10px]">
                <div className="bg-[#F6F1E9] py-1 rounded-lg">
                  <span className="text-[#5E7467]">P </span>
                  <strong className="text-[#17332A]">{macros.protein_g}g</strong>
                </div>
                <div className="bg-[#F6F1E9] py-1 rounded-lg">
                  <span className="text-[#5E7467]">C </span>
                  <strong className="text-[#17332A]">{macros.carbs_g}g</strong>
                </div>
                <div className="bg-[#F6F1E9] py-1 rounded-lg">
                  <span className="text-[#5E7467]">F </span>
                  <strong className="text-[#17332A]">{macros.fat_g}g</strong>
                </div>
              </div>
            </div>

            {/* Tile 2: Agni (Digestive Fire) Card */}
            <div className="bg-white rounded-[28px] p-4 border border-[#E6DFD3] shadow-[0_8px_30px_rgb(31,45,38,0.04)] flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5E7467]">
                  Agni Fire
                </span>
                <div className="w-7 h-7 rounded-full bg-[#FCF0EB] text-[#C85A28] flex items-center justify-center">
                  <Flame size={15} />
                </div>
              </div>

              <div>
                <div className="flex items-baseline gap-1">
                  <span className="font-serif-editorial text-3xl font-semibold text-[#17332A]">
                    {agniScore}
                  </span>
                  <span className="text-xs font-semibold text-[#5E7467]">/ 100</span>
                </div>
                <p className="text-[11px] font-semibold text-[#17332A] mt-1">
                  {agniScore >= 85
                    ? 'Strong Peak Fire'
                    : agniScore >= 65
                    ? 'Steady Rhythm'
                    : 'Sensitive Digestion'}
                </p>
              </div>

              <div className="space-y-1">
                <div className="w-full h-2 bg-[#F6F1E9] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#B88326] to-[#C85A28] transition-all duration-500"
                    style={{ width: `${agniScore}%` }}
                  />
                </div>
                <p className="text-[10px] text-[#5E7467]">
                  Zero Viruddha clashes boost Agni
                </p>
              </div>
            </div>

            {/* Tile 3: Today's Thermal Balance & Ritu Card */}
            <div className="bg-white rounded-[28px] p-4 border border-[#E6DFD3] shadow-[0_8px_30px_rgb(31,45,38,0.04)] flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5E7467]">
                  Thermal &amp; Ritu
                </span>
                <Sparkles size={14} className="text-[#B88326]" />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#17332A]">
                  <span>
                    {todayVirya >= 1.5
                      ? 'Ushna (Warming)'
                      : todayVirya <= -1.5
                      ? 'Sheeta (Cooling)'
                      : 'Balanced'}
                  </span>
                  <span className="text-[11px] text-[#5E7467]">
                    {todayVirya > 0 ? `+${todayVirya}` : todayVirya}
                  </span>
                </div>

                <div className="relative h-2 rounded-full bg-gradient-to-r from-[#1F6E7A] via-[#E6DFD3] to-[#C85A28]">
                  <span
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-[#17332A] shadow-xs"
                    style={{ left: `${viryaBarPercent}%` }}
                  />
                </div>
              </div>

              <p className="text-[10px] text-[#5E7467] leading-snug line-clamp-2">
                {ritu?.practical_tip || 'Favor warm freshly cooked Indian meals with cumin and ghee.'}
              </p>
            </div>
          </div>

          {/* Quick Thali Builder Link Card */}
          <div
            onClick={() => onNavigate('foods')}
            className="bg-white hover:bg-[#FAF7F2] cursor-pointer rounded-[24px] p-4 border border-[#E6DFD3] shadow-[0_4px_18px_rgb(23,51,42,0.03)] flex items-center justify-between transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#F6F1E9] text-[#17332A] flex items-center justify-center border border-[#E6DFD3]">
                <UtensilsCrossed size={18} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#17332A]">
                  Interactive 63-Dish Thali Builder
                </h4>
                <p className="text-[11px] text-[#5E7467]">
                  Combine rotis, dals &amp; curd to test Viruddha Ahara rules manually
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#C85A28] px-3 py-1.5 rounded-full bg-[#FCF0EB] shrink-0">
              Open →
            </span>
          </div>
        </div>
      </div>

      {/* Modals */}
      {scanResult && (
        <ScanResultModal
          scanResult={scanResult}
          allFoods={allFoods}
          onClose={() => setScanResult(null)}
          onMealLogged={(newAvatar) => {
            if (onAvatarUpdated) onAvatarUpdated(newAvatar);
            refreshDashboard();
          }}
        />
      )}

      {showVoiceModal && (
        <VoiceLogModal
          onClose={() => setShowVoiceModal(false)}
          onVoiceScanComplete={(res) => setScanResult(res)}
        />
      )}

      {showShareModal && (
        <ShareCardModal
          user={user}
          avatar={avatarState || null}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
};
