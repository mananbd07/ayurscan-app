import React from 'react';
import { History, Flame, Calendar, TrendingUp, Sparkles, Clock } from 'lucide-react';

export const HistoryPage: React.FC = () => {
  return (
    <div className="space-y-4 pb-24 pt-2">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-4 border border-[#1B3830]/10 shadow-xs space-y-1">
        <div className="flex items-center gap-2 text-xs font-bold text-[#2F5D50]">
          <History size={16} />
          <span>Digestive Journey</span>
        </div>
        <h2 className="text-base font-bold text-[#1B3830]">Meal History & Agni Meter</h2>
        <p className="text-xs text-[#1B3830]/70">
          Track 48-hour thermal heat accumulation and digestive fire stability.
        </p>
      </div>

      {/* Planned Feature Cards (Task 4) */}
      <div className="bg-[#FAF6F0] rounded-2xl p-4 border border-[#2F5D50]/20 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#1B3830]">Task 4 Engine Preview</span>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-[#2F5D50] text-[#FAF6F0] px-2 py-0.5 rounded-full">
            Coming in Task 4
          </span>
        </div>

        <div className="space-y-2.5">
          <div className="bg-white p-3 rounded-xl border border-[#1B3830]/10 flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#FDF0ED] text-[#D96B27] flex items-center justify-center shrink-0">
              <Flame size={18} />
            </div>
            <div>
              <h4 className="font-bold text-xs text-[#1B3830]">48-Hour Thermal Heat Load Meter</h4>
              <p className="text-[11px] text-[#1B3830]/70 mt-0.5 leading-snug">
                Detects consecutive Ushna meals before hyperacidity or inflammatory Pitta flare-ups occur.
              </p>
            </div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-[#1B3830]/10 flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#E7EFEA] text-[#2F5D50] flex items-center justify-center shrink-0">
              <TrendingUp size={18} />
            </div>
            <div>
              <h4 className="font-bold text-xs text-[#1B3830]">Ojas & Streak Accumulator</h4>
              <p className="text-[11px] text-[#1B3830]/70 mt-0.5 leading-snug">
                Earn vitality (Ojas) points for meals cooked with balancing spices, seasonal vegetables, and zero Viruddha clashes.
              </p>
            </div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-[#1B3830]/10 flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#E6F4F1] text-[#2B7A8B] flex items-center justify-center shrink-0">
              <Calendar size={18} />
            </div>
            <div>
              <h4 className="font-bold text-xs text-[#1B3830]">Weekly Dinacharya & Ritucharya Audit</h4>
              <p className="text-[11px] text-[#1B3830]/70 mt-0.5 leading-snug">
                Compare your meal timings against Ayurvedic circadian dosha clocks (Kapha morning, Pitta noon, Vata dusk).
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State Mock */}
      <div className="bg-white rounded-2xl p-6 text-center border border-[#1B3830]/10 space-y-2">
        <div className="w-12 h-12 rounded-full bg-[#FAF6F0] text-[#1B3830]/40 flex items-center justify-center mx-auto">
          <Clock size={24} />
        </div>
        <h4 className="text-xs font-bold text-[#1B3830]">No Saved Meal History Yet</h4>
        <p className="text-[11px] text-[#1B3830]/60 max-w-xs mx-auto">
          In Task 1, use the &ldquo;Foods & Thali&rdquo; tab to test live deterministic plate calculations. Persistent meal logs and Agni graphs activate in Task 4.
        </p>
      </div>
    </div>
  );
};
