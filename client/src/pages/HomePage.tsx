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
import { HomeBentoSkeleton } from '../components/Skeletons';
import { useToast } from '../components/Toast';
import { getTodayDashboard } from '../lib/api';

interface HomePageProps {
  onNavigate: (tab: NavTab) => void;
  foodCount: number | null;
  allFoods: FoodItem[];
  user: UserRecord | null;
  avatarState?: AvatarStateRecord | null;
  visionConfigured?: boolean;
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
  foodCount,
  allFoods,
  user,
  avatarState,
  visionConfigured = true,
  onAvatarUpdated,
  scannerSectionRef
}) => {
  const [scanResult, setScanResult] = useState<ScanFoodResponse | null>(null);
  const [showVoiceModal, setShowVoiceModal] = useState<boolean>(false);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [dashboard, setDashboard] = useState<any>(null);
  const [dashboardLoaded, setDashboardLoaded] = useState<boolean>(false);
  const toast = useToast();

  const refreshDashboard = () => {
    getTodayDashboard()
      .then((data) => setDashboard(data))
      .catch((err) => console.warn('Dashboard fetch error:', err))
      .finally(() => setDashboardLoaded(true));
  };

  useEffect(() => {
    let active = true;
    getTodayDashboard()
      .then((data) => {
        if (active) setDashboard(data);
      })
      .catch((err) => console.warn('Dashboard fetch error:', err))
      .finally(() => {
        if (active) setDashboardLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const todayCalories = dashboard?.today_calories ?? 0;
  const targetCalories = dashboard?.target_calories ?? user?.daily_calorie_target ?? 2000;
  const remainingCalories = Math.max(0, Math.round(targetCalories - todayCalories));
  const macros = dashboard?.today_macros || { protein_g: 0, carbs_g: 0, fat_g: 0 };
  const agniScore = Math.max(0, Math.min(100, dashboard?.agni_score ?? 80));
  const todayVirya = dashboard?.today_net_virya ?? 0;
  const ritu = dashboard?.ritu;

  const calPercent = Math.min(100, Math.round((todayCalories / Math.max(1, targetCalories)) * 100));
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - calPercent / 100);

  // Agni Semi-Circular Gauge Geometry (arc length = pi * 42)
  const agniArcRadius = 42;
  const agniArcLength = Math.PI * agniArcRadius;
  const agniArcOffset = agniArcLength * (1 - agniScore / 100);

  // Macro daily reference bars
  const pPct = Math.min(100, Math.round((macros.protein_g / 65) * 100));
  const cPct = Math.min(100, Math.round((macros.carbs_g / 250) * 100));
  const fPct = Math.min(100, Math.round((macros.fat_g / 65) * 100));

  const viryaBarPercent = Math.max(8, Math.min(92, 50 + (todayVirya / 6) * 42));
  const { greeting, subtitle } = getISTGreeting();
  const displayName = user?.name ? user.name.split(' ')[0] : 'Explorer';
  const catalogCount = foodCount ?? (allFoods.length > 0 ? allFoods.length : 169);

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
                <span className="text-[#5E7467] font-medium border-l border-[#E6DFD3] pl-2 tabular-nums">
                  {ritu.temp_celsius}°C · {ritu.city}
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-[#FAF7F2] px-3.5 py-2 rounded-full border border-[#E6DFD3] shadow-[0_4px_14px_rgb(23,51,42,0.03)] text-xs font-semibold text-[#17332A] active:scale-[0.98]"
          >
            <Share2 size={13} className="text-[#C85A28]" />
            <span>Share Card</span>
          </button>
        </div>
      </div>

      {/* 2-Column Desktop Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Hero Personalized AI Avatar Stage */}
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
            visionConfigured={visionConfigured}
          />

          {/* 3-Tile Vitals Bento Row */}
          {!dashboardLoaded ? (
            <HomeBentoSkeleton />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Tile 1: Daily Calories Ring + Macro Progress Bars */}
              <div className="bg-white rounded-[28px] p-4 border border-[#E6DFD3] shadow-[0_8px_30px_rgb(31,45,38,0.04)] flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#5E7467]">
                    Daily Energy
                  </span>
                  <span className="text-[10px] font-bold text-[#17332A] bg-[#F6F1E9] border border-[#E6DFD3]/70 px-2 py-0.5 rounded-full tabular-nums">
                    {remainingCalories} left
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <svg viewBox="0 0 64 64" className="w-16 h-16 shrink-0">
                    <defs>
                      <linearGradient id="calRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor={calPercent > 105 ? '#C85A28' : '#2F5D50'} />
                        <stop offset="100%" stopColor={calPercent > 105 ? '#D97724' : '#B88326'} />
                      </linearGradient>
                    </defs>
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
                      stroke="url(#calRingGrad)"
                      strokeWidth="6"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      strokeLinecap="round"
                      transform="rotate(-90 32 32)"
                      className="transition-all duration-500"
                    />
                  </svg>

                  <div>
                    <div className="font-serif-editorial text-2xl font-semibold text-[#17332A] leading-none tabular-nums">
                      {Math.round(todayCalories)}
                    </div>
                    <span className="text-[11px] text-[#5E7467] font-medium tabular-nums">
                      / {targetCalories} kcal
                    </span>
                  </div>
                </div>

                {/* Mini Protein / Carbs / Fat Progress Bars */}
                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[#E6DFD3]/70 text-[10px]">
                  <div className="space-y-1">
                    <div className="flex justify-between tabular-nums">
                      <span className="text-[#5E7467]">P</span>
                      <strong className="text-[#17332A]">{macros.protein_g}g</strong>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F6F1E9] overflow-hidden">
                      <div className="h-full bg-[#17332A] rounded-full transition-all duration-500" style={{ width: `${pPct}%` }} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between tabular-nums">
                      <span className="text-[#5E7467]">C</span>
                      <strong className="text-[#17332A]">{macros.carbs_g}g</strong>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F6F1E9] overflow-hidden">
                      <div className="h-full bg-[#B88326] rounded-full transition-all duration-500" style={{ width: `${cPct}%` }} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between tabular-nums">
                      <span className="text-[#5E7467]">F</span>
                      <strong className="text-[#17332A]">{macros.fat_g}g</strong>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F6F1E9] overflow-hidden">
                      <div className="h-full bg-[#C85A28] rounded-full transition-all duration-500" style={{ width: `${fPct}%` }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Tile 2: Agni (Digestive Fire) Semi-Circular Arc Gauge */}
              <div className="bg-white rounded-[28px] p-4 border border-[#E6DFD3] shadow-[0_8px_30px_rgb(31,45,38,0.04)] flex flex-col justify-between space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#5E7467]">
                    Agni Fire
                  </span>
                  <div className="w-7 h-7 rounded-full bg-[#FCF0EB] text-[#C85A28] border border-[#C85A28]/20 flex items-center justify-center">
                    <Flame size={14} />
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <svg viewBox="0 0 110 64" className="w-28 h-16 overflow-visible">
                    <defs>
                      <linearGradient id="agniEmberGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#B88326" />
                        <stop offset="55%" stopColor="#D97724" />
                        <stop offset="100%" stopColor="#C85A28" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 13 54 A 42 42 0 0 1 97 54"
                      fill="none"
                      stroke="#F0E9DC"
                      strokeWidth="8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 13 54 A 42 42 0 0 1 97 54"
                      fill="none"
                      stroke="url(#agniEmberGrad)"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={agniArcLength}
                      strokeDashoffset={agniArcOffset}
                      className="transition-all duration-500"
                    />
                    <text
                      x="55"
                      y="50"
                      textAnchor="middle"
                      className="fill-[#17332A] font-serif-editorial text-2xl font-semibold tabular-nums"
                    >
                      {agniScore}
                    </text>
                  </svg>
                  <p className="text-[11px] font-bold text-[#17332A] text-center">
                    {agniScore >= 85
                      ? 'Tejas Peak Digestive Fire'
                      : agniScore >= 65
                      ? 'Balanced Steady Agni'
                      : 'Needs Gentle Kindling'}
                  </p>
                </div>

                <p className="text-[10px] text-[#5E7467] text-center">
                  {agniScore >= 85
                    ? 'Balanced timing sustains peak Agni'
                    : agniScore >= 65
                    ? 'Warm spices & light portions support Agni'
                    : 'Watch late meals & clashes to restore Agni'}
                </p>
              </div>

              {/* Tile 3: Today's Thermal Balance & Ritu */}
              <div className="bg-white rounded-[28px] p-4 border border-[#E6DFD3] shadow-[0_8px_30px_rgb(31,45,38,0.04)] flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#5E7467] whitespace-nowrap">
                    Thermal &amp; Ritu
                  </span>
                  {ritu ? (
                    <span className="text-[10px] font-bold text-[#17332A] bg-[#F6F1E9] px-2 py-0.5 rounded-full border border-[#E6DFD3] whitespace-nowrap shrink-0">
                      {ritu.sanskrit_name}
                    </span>
                  ) : (
                    <Sparkles size={14} className="text-[#B88326]" />
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#17332A]">
                    <span>
                      {todayVirya >= 1.5
                        ? 'Ushna (Warming)'
                        : todayVirya <= -1.5
                        ? 'Sheeta (Cooling)'
                        : 'Sama (Balanced)'}
                    </span>
                    <span className="text-[11px] text-[#5E7467] tabular-nums">
                      {todayVirya > 0 ? `+${todayVirya}` : todayVirya}
                    </span>
                  </div>

                  <div className="relative h-2.5 rounded-full bg-gradient-to-r from-[#1F6E7A] via-[#2F5D50] to-[#C85A28]">
                    <span
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-[#17332A] shadow-[0_0_8px_rgba(23,51,42,0.35)] transition-all duration-300"
                      style={{ left: `${viryaBarPercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-semibold text-[#5E7467]">
                    <span>Sheeta</span>
                    <span>Sama</span>
                    <span>Ushna</span>
                  </div>
                </div>

                <p className="text-[10px] text-[#5E7467] leading-relaxed">
                  {ritu?.practical_tip || 'Favor warm freshly cooked Indian meals with cumin and ghee.'}
                </p>
              </div>
            </div>
          )}

          {/* Quick Thali Builder Link Card */}
          <div
            onClick={() => onNavigate('foods')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onNavigate('foods');
            }}
            className="bg-white hover:bg-[#FAF7F2] cursor-pointer rounded-[24px] p-4 border border-[#E6DFD3] shadow-[0_4px_18px_rgb(23,51,42,0.03)] flex items-center justify-between transition-all active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#F6F1E9] text-[#17332A] flex items-center justify-center border border-[#E6DFD3]">
                <UtensilsCrossed size={18} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#17332A] tabular-nums">
                  Interactive {catalogCount}-Dish Thali Builder
                </h4>
                <p className="text-[11px] text-[#5E7467]">
                  Combine rotis, dals &amp; fruits to test Viruddha Ahara rules manually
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
            toast.success('Meal logged — Avatar & Agni fire updated!');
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
