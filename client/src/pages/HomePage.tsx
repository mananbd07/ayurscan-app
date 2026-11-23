import React from 'react';
import { Camera, Sparkles, Flame, ShieldAlert, ArrowRight, HeartPulse, ChevronRight, Activity } from 'lucide-react';
import type { NavTab } from '../components/BottomNav';

interface HomePageProps {
  onNavigate: (tab: NavTab) => void;
  foodCount: number | null;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, foodCount }) => {
  return (
    <div className="space-y-4 pb-24 pt-2">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#2F5D50] to-[#1B3830] text-[#FAF6F0] rounded-2xl p-4 shadow-sm relative overflow-hidden">
        <div className="absolute right-[-20px] bottom-[-20px] w-32 h-32 rounded-full bg-white/5 pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center gap-1.5 text-xs text-[#D96B27] font-semibold tracking-wide uppercase">
            <Sparkles size={14} />
            <span>Ayurvedic Ahara Intelligence</span>
          </div>
          <h2 className="text-xl font-bold mt-1 text-[#FAF6F0]">
            Balance Your Agni & Doshas
          </h2>
          <p className="text-xs text-[#FAF6F0]/80 mt-1 leading-relaxed">
            Scan Indian meals or build your Thali to decode thermal virya, doshic balance, and avert Viruddha Ahara food clashes.
          </p>
        </div>
      </div>

      {/* Personalized Avatar Preview Card */}
      <div className="bg-white rounded-2xl p-4 border border-[#1B3830]/10 shadow-sm relative overflow-hidden">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {/* Visual Aura Orb Placeholder */}
            <div className="relative w-14 h-14 rounded-full bg-gradient-to-tr from-[#2F5D50]/20 via-[#80B89D]/40 to-[#F2C94C]/30 flex items-center justify-center p-1 border-2 border-[#2F5D50]/30 shadow-inner">
              <div className="w-10 h-10 rounded-full bg-gradient-to-b from-[#FAF6F0] to-[#E7EFEA] flex items-center justify-center text-xl shadow-sm animate-pulse">
                🧘‍♂️
              </div>
              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center" title="Balanced State">
                <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-[#1B3830]">Your Ayurvedic Body</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E7EFEA] text-[#2F5D50] border border-[#2F5D50]/20">
                  Balanced & Calm
                </span>
              </div>
              <p className="text-xs text-[#1B3830]/70 mt-0.5">
                Thermal Aura: <strong className="text-[#2B7A8B]">Neutral-Cool</strong> • Ojas: <strong className="text-[#2F5D50]">72/100</strong>
              </p>
            </div>
          </div>
          <span className="text-[10px] font-semibold text-[#D96B27] bg-[#FDF0ED] px-2 py-0.5 rounded-full border border-[#D96B27]/20">
            Preview
          </span>
        </div>

        <div className="mt-3 pt-3 border-t border-[#1B3830]/5 flex items-center justify-between text-xs text-[#1B3830]/60">
          <span className="flex items-center gap-1.5">
            <Activity size={14} className="text-[#2F5D50]" />
            Dynamic SVG Avatar Engine activating in Task 3
          </span>
          <button
            onClick={() => onNavigate('profile')}
            className="text-[11px] font-semibold text-[#2F5D50] hover:underline flex items-center gap-0.5"
          >
            Prakriti Quiz <ChevronRight size={12} />
          </button>
        </div>
      </div>

      {/* Primary Food Scanner CTA Card */}
      <div className="bg-gradient-to-b from-white to-[#FAF6F0] rounded-2xl p-5 border-2 border-dashed border-[#2F5D50]/30 shadow-sm text-center">
        <div className="w-16 h-16 rounded-full bg-[#E7EFEA] text-[#2F5D50] mx-auto flex items-center justify-center shadow-inner mb-3">
          <Camera size={32} strokeWidth={2} />
        </div>
        <h3 className="font-bold text-base text-[#1B3830]">Instant Indian Meal Scanner</h3>
        <p className="text-xs text-[#1B3830]/70 mt-1 max-w-xs mx-auto leading-relaxed">
          AI Vision recognizes Rotis, Dals, Sabzis & Curries to predict thermal virya, doshas, and calories.
        </p>

        <div className="mt-4 flex flex-col gap-2 max-w-xs mx-auto">
          <button
            type="button"
            className="w-full py-2.5 px-4 bg-[#2F5D50]/15 text-[#2F5D50] font-semibold text-xs rounded-xl flex items-center justify-center gap-2 cursor-not-allowed"
            disabled
          >
            <Camera size={16} />
            Camera Vision Scanner (Ready in Task 2)
          </button>

          <button
            type="button"
            onClick={() => onNavigate('foods')}
            className="w-full py-2.5 px-4 bg-[#D96B27] hover:bg-[#C25A1D] text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <span>Try Interactive Thali Builder</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {/* Core Ayurvedic Principles Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div
          onClick={() => onNavigate('foods')}
          className="bg-white p-3.5 rounded-2xl border border-[#1B3830]/10 shadow-sm cursor-pointer hover:border-[#2F5D50]/40 transition-colors"
        >
          <div className="w-8 h-8 rounded-lg bg-[#FDF0ED] text-[#D96B27] flex items-center justify-center mb-2">
            <Flame size={18} />
          </div>
          <h4 className="font-bold text-xs text-[#1B3830]">Virya Thermal Load</h4>
          <p className="text-[11px] text-[#1B3830]/70 mt-0.5 leading-snug">
            Heating (Ushna) vs Cooling (Sheeta) digestive reactions.
          </p>
        </div>

        <div
          onClick={() => onNavigate('foods')}
          className="bg-white p-3.5 rounded-2xl border border-[#1B3830]/10 shadow-sm cursor-pointer hover:border-[#2F5D50]/40 transition-colors"
        >
          <div className="w-8 h-8 rounded-lg bg-[#E7EFEA] text-[#2F5D50] flex items-center justify-center mb-2">
            <ShieldAlert size={18} />
          </div>
          <h4 className="font-bold text-xs text-[#1B3830]">Viruddha Ahara</h4>
          <p className="text-[11px] text-[#1B3830]/70 mt-0.5 leading-snug">
            8 Charaka rules preventing toxic Ama combinations.
          </p>
        </div>
      </div>

      {/* Quick Test Highlight Banner */}
      <div className="bg-[#FAF6F0] rounded-2xl p-3.5 border border-[#D96B27]/30 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#D96B27]/10 text-[#D96B27] flex items-center justify-center flex-shrink-0">
            <Flame size={20} />
          </div>
          <div>
            <h5 className="text-xs font-bold text-[#1B3830]">Test "Curd at Dinner" Rule</h5>
            <p className="text-[11px] text-[#1B3830]/70">See how nighttime Dahi triggers Abhishyandi warning</p>
          </div>
        </div>
        <button
          onClick={() => onNavigate('foods')}
          className="px-2.5 py-1.5 bg-[#D96B27] text-white text-xs font-semibold rounded-lg shrink-0 shadow-sm"
        >
          Test Now
        </button>
      </div>
    </div>
  );
};
