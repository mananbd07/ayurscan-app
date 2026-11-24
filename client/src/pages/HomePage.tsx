import React, { useState } from 'react';
import { Sparkles, Flame, ShieldAlert, ArrowRight, Activity, ChevronRight } from 'lucide-react';
import type { NavTab } from '../components/BottomNav';
import type { ScanFoodResponse, AvatarStateRecord, FoodItem } from '../types';
import { FoodScanner } from '../components/FoodScanner';
import { ScanResultModal } from '../components/ScanResultModal';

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

  const aura = avatarState?.thermal_aura || 'balanced';
  const mood = avatarState?.short_term_mood || 'balanced';
  const ojas = avatarState?.ojas_score ?? 72;
  const streak = avatarState?.healthy_streak_days ?? 0;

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

      {/* Personalized Avatar Hero Preview Card */}
      <div className="bg-white rounded-3xl p-4 border border-[#1B3830]/10 shadow-sm relative overflow-hidden space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {/* Visual Aura Orb */}
            <div
              className={`relative w-14 h-14 rounded-full flex items-center justify-center p-1 border-2 shadow-inner transition-all duration-300 ${
                aura === 'hot'
                  ? 'bg-orange-100 border-[#D96B27]'
                  : aura === 'warm'
                  ? 'bg-amber-50 border-amber-400'
                  : aura === 'cool'
                  ? 'bg-teal-50 border-[#2B7A8B]'
                  : 'bg-emerald-50 border-[#2F5D50]'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-xl shadow-xs">
                {mood === 'warm_agitated'
                  ? '🔥'
                  : mood === 'sluggish_heavy'
                  ? '😴'
                  : mood === 'radiant'
                  ? '✨'
                  : mood === 'dry_restless'
                  ? '💨'
                  : '🧘‍♂️'}
              </div>
              <span
                className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center ${
                  aura === 'hot'
                    ? 'bg-orange-500'
                    : aura === 'warm'
                    ? 'bg-amber-500'
                    : aura === 'cool'
                    ? 'bg-teal-500'
                    : 'bg-emerald-500'
                }`}
                title={`Thermal Aura: ${aura}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-[#1B3830]">Your Ayurvedic Body</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E7EFEA] text-[#2F5D50] border border-[#2F5D50]/20 capitalize">
                  {mood.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-[#1B3830]/70 mt-0.5">
                Aura: <strong className="capitalize">{aura}</strong> • Ojas:{' '}
                <strong className="text-[#2F5D50]">{ojas}/100</strong> • Streak:{' '}
                <strong>{streak}d</strong>
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigate('profile')}
            className="text-[10px] font-bold text-[#2F5D50] bg-[#FAF6F0] px-2 py-1 rounded-xl border border-[#2F5D50]/20 hover:bg-[#E7EFEA]"
          >
            Prakriti Quiz
          </button>
        </div>

        {avatarState?.status_narrative && (
          <p className="text-[11px] text-[#1B3830]/75 bg-[#FAF6F0] p-2 rounded-xl italic border border-[#1B3830]/5">
            &ldquo;{avatarState.status_narrative}&rdquo;
          </p>
        )}
      </div>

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
