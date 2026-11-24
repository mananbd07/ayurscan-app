import React, { useState } from 'react';
import { Sparkles, Flame, ShieldAlert, ArrowRight, Activity, ChevronRight } from 'lucide-react';
import type { NavTab } from '../components/BottomNav';
import type { ScanFoodResponse, AvatarStateRecord, FoodItem } from '../types';
import { FoodScanner } from '../components/FoodScanner';
import { ScanResultModal } from '../components/ScanResultModal';
import { AyurAvatar } from '../components/AyurAvatar';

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

  return (
    <div className="space-y-4 pb-28 pt-2">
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

      {/* Real Live Food Scanner (Task 2) */}
      <FoodScanner onScanComplete={(res) => setScanResult(res)} />

      {/* Quick Thali Builder CTA */}
      <div className="bg-[#FAF6F0] rounded-2xl p-3.5 border border-[#D96B27]/30 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#D96B27]/10 text-[#D96B27] flex items-center justify-center shrink-0">
            <Flame size={20} />
          </div>
          <div>
            <h5 className="text-xs font-bold text-[#1B3830]">Manual Plate Builder</h5>
            <p className="text-[11px] text-[#1B3830]/70">Explore 63 Indian foods & test combinations</p>
          </div>
        </div>
        <button
          onClick={() => onNavigate('foods')}
          className="px-3 py-1.5 bg-[#D96B27] text-white text-xs font-semibold rounded-xl shadow-sm shrink-0"
        >
          Open Thali
        </button>
      </div>

      {/* Interactive Scan Result Modal */}
      {scanResult && (
        <ScanResultModal
          scanResult={scanResult}
          allFoods={allFoods}
          onClose={() => setScanResult(null)}
          onMealLogged={(newAvatar) => {
            if (onAvatarUpdated) onAvatarUpdated(newAvatar);
          }}
        />
      )}
    </div>
  );
};
