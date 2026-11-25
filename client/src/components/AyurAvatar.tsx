import React, { useState } from 'react';
import { Sliders, Sparkles, Flame, Snowflake, Leaf } from 'lucide-react';
import type { PrakritiType } from '../types';

interface AyurAvatarProps {
  thermalAura?: 'cool' | 'balanced' | 'warm' | 'hot';
  shortTermMood?: 'radiant' | 'balanced' | 'warm_agitated' | 'sluggish_heavy' | 'dry_restless';
  ojasScore?: number;
  physiqueIndex?: number; // -10.0 to +10.0
  prakritiPrimary?: PrakritiType;
  userName?: string;
  healthyStreakDays?: number;
  statusNarrative?: string;
  onRetakeQuiz?: () => void;
}

export const AyurAvatar: React.FC<AyurAvatarProps> = ({
  thermalAura = 'balanced',
  shortTermMood = 'balanced',
  ojasScore = 75,
  physiqueIndex = 0,
  prakritiPrimary = 'balanced',
  userName = 'Explorer',
  healthyStreakDays = 0,
  statusNarrative,
  onRetakeQuiz
}) => {
  const [previewMode, setPreviewMode] = useState<boolean>(false);
  const [shiftValue, setShiftValue] = useState<number>(20); // 0 = Radiant Streak ... 100 = Heavy/Heating Surplus

  // Derive preview state smoothly from slider
  const getSimulatedState = (val: number) => {
    if (val <= 25) {
      return {
        aura: 'balanced' as const,
        mood: 'radiant' as const,
        ojas: 92,
        physique: -2
      };
    }
    if (val <= 50) {
      return {
        aura: 'cool' as const,
        mood: 'balanced' as const,
        ojas: 78,
        physique: 0
      };
    }
    if (val <= 75) {
      return {
        aura: 'warm' as const,
        mood: 'warm_agitated' as const,
        ojas: 64,
        physique: 4.5
      };
    }
    return {
      aura: 'hot' as const,
      mood: 'sluggish_heavy' as const,
      ojas: 51,
      physique: 8.5
    };
  };

  const sim = getSimulatedState(shiftValue);
  const activeAura = previewMode ? sim.aura : thermalAura;
  const activeMood = previewMode ? sim.mood : shortTermMood;
  const activeOjas = previewMode ? sim.ojas : ojasScore;
  const activePhysique = previewMode ? sim.physique : physiqueIndex;

  const getAuraStyles = () => {
    switch (activeAura) {
      case 'hot':
        return {
          outerBg: 'rgba(200, 90, 40, 0.22)',
          innerBg: 'rgba(200, 90, 40, 0.34)',
          ringStroke: '#C85A28',
          badgeBg: 'bg-[#FCF0EB] text-[#C85A28] border-[#C85A28]/25',
          label: 'Ushna · Elevated Heat',
          icon: Flame
        };
      case 'warm':
        return {
          outerBg: 'rgba(184, 131, 38, 0.20)',
          innerBg: 'rgba(200, 90, 40, 0.22)',
          ringStroke: '#B88326',
          badgeBg: 'bg-[#FDF6E7] text-[#9E6E1B] border-[#B88326]/30',
          label: 'Warming Aura',
          icon: Flame
        };
      case 'cool':
        return {
          outerBg: 'rgba(31, 110, 122, 0.18)',
          innerBg: 'rgba(31, 110, 122, 0.28)',
          ringStroke: '#1F6E7A',
          badgeBg: 'bg-[#EAF4F6] text-[#1F6E7A] border-[#1F6E7A]/25',
          label: 'Sheeta · Cooling',
          icon: Snowflake
        };
      default:
        return {
          outerBg: 'rgba(94, 116, 103, 0.16)',
          innerBg: 'rgba(184, 131, 38, 0.18)',
          ringStroke: '#17332A',
          badgeBg: 'bg-[#EDF4F0] text-[#17332A] border-[#5E7467]/30',
          label: 'Sattvic Equilibrium',
          icon: Leaf
        };
    }
  };

  const auraInfo = getAuraStyles();
  const AuraIcon = auraInfo.icon;

  // Dynamic torso curvature based on physiqueIndex (-10 to +10)
  const torsoWidth = Math.max(40, Math.min(68, 52 + activePhysique * 1.4));
  const moodLabel = activeMood.replace('_', ' ');

  return (
    <div className="bg-white rounded-[28px] p-5 border border-[#E6DFD3] shadow-[0_8px_30px_rgb(31,45,38,0.04)] flex flex-col justify-between space-y-4 relative overflow-hidden">
      {/* Subtle top-left editorial wash */}
      <div
        className="absolute -top-24 -right-24 w-56 h-56 rounded-full pointer-events-none blur-3xl opacity-45"
        style={{ backgroundColor: auraInfo.outerBg }}
      />

      {/* Top Metadata Header */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#5E7467]">
              Body Vitality Twin
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F6F1E9] text-[#17332A] border border-[#E6DFD3] capitalize">
              {prakritiPrimary} Prakriti
            </span>
          </div>
          <h3 className="font-serif-editorial text-lg font-semibold text-[#17332A] mt-0.5">
            {userName}&apos;s Aura
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F6F1E9] text-[#17332A] border border-[#E6DFD3]">
            {healthyStreakDays}d Streak
          </span>
        </div>
      </div>

      {/* Concentric Avatar Stage */}
      <div className="relative flex flex-col items-center justify-center py-3">
        {/* Outer Breathing Aura Halo */}
        <div
          className="absolute w-52 h-52 rounded-full blur-2xl animate-aura-pulse pointer-events-none"
          style={{ backgroundColor: auraInfo.outerBg }}
        />
        {/* Inner Concentrated Aura Halo */}
        <div
          className="absolute w-36 h-36 rounded-full blur-xl animate-aura-pulse pointer-events-none"
          style={{ backgroundColor: auraInfo.innerBg, animationDelay: '0.9s' }}
        />

        {/* Expressive 60-FPS Parametric SVG Avatar */}
        <svg viewBox="0 0 220 220" className="w-48 h-48 relative z-10 transition-all duration-300">
          <defs>
            <linearGradient id="editorialSkin" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFE2C8" />
              <stop offset="100%" stopColor="#EBB086" />
            </linearGradient>
            <linearGradient id="editorialRobes" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1F4438" />
              <stop offset="100%" stopColor="#11261F" />
            </linearGradient>
          </defs>

          {/* Subtle Lotus Mandala Background */}
          <circle
            cx="110"
            cy="110"
            r="96"
            fill="none"
            stroke="#E6DFD3"
            strokeWidth="1.2"
            strokeDasharray="4 6"
          />

          {/* Ojas Score Circular Track */}
          <circle
            cx="110"
            cy="110"
            r="88"
            fill="none"
            stroke="#F0E9DC"
            strokeWidth="4.5"
          />
          <circle
            cx="110"
            cy="110"
            r="88"
            fill="none"
            stroke={auraInfo.ringStroke}
            strokeWidth="4.5"
            strokeDasharray={2 * Math.PI * 88}
            strokeDashoffset={2 * Math.PI * 88 * (1 - activeOjas / 100)}
            strokeLinecap="round"
            transform="rotate(-90 110 110)"
            className="transition-all duration-500"
          />

          {/* Shoulders & Silhouette (Smoothly Morphs with Physique Index) */}
          <path
            d={`M ${110 - torsoWidth} 182 Q 110 146 ${110 + torsoWidth} 182 L ${
              110 + torsoWidth + 6
            } 198 Q 110 205 ${110 - torsoWidth - 6} 198 Z`}
            fill="url(#editorialRobes)"
            className="transition-all duration-300"
          />
          {/* Saffron Angavastram Sash */}
          <path
            d={`M ${110 - torsoWidth * 0.45} 166 Q 110 182 ${110 + torsoWidth * 0.45} 166`}
            fill="none"
            stroke="#C85A28"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.85"
          />

          {/* Neck */}
          <rect x="103" y="122" width="14" height="18" rx="4" fill="url(#editorialSkin)" />

          {/* Head */}
          <circle cx="110" cy="92" r="34" fill="url(#editorialSkin)" />

          {/* Hair / Topknot */}
          <path d="M 80 86 C 80 54 140 54 140 86 C 133 70 87 70 80 86 Z" fill="#23140E" />
          <circle cx="110" cy="54" r="10.5" fill="#23140E" />

          {/* Facial Expressions */}
          {activeMood === 'radiant' && (
            <>
              <path d="M 96 89 Q 100 84 104 89" stroke="#23140E" strokeWidth="2.3" strokeLinecap="round" fill="none" />
              <path d="M 116 89 Q 120 84 124 89" stroke="#23140E" strokeWidth="2.3" strokeLinecap="round" fill="none" />
              <path d="M 100 104 Q 110 113 120 104" stroke="#23140E" strokeWidth="2.3" strokeLinecap="round" fill="none" />
              <circle cx="110" cy="78" r="2.6" fill="#C85A28" />
            </>
          )}

          {activeMood === 'balanced' && (
            <>
              <path d="M 96 90 Q 100 86.5 104 90" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
              <path d="M 116 90 Q 120 86.5 124 90" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
              <path d="M 102 104 Q 110 109.5 118 104" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
              <circle cx="110" cy="78" r="2.2" fill="#B88326" />
            </>
          )}

          {activeMood === 'warm_agitated' && (
            <>
              <path d="M 95 84 L 104 88" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
              <path d="M 125 84 L 116 88" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
              <circle cx="100" cy="91" r="2.5" fill="#23140E" />
              <circle cx="120" cy="91" r="2.5" fill="#23140E" />
              <circle cx="91" cy="98" r="5.5" fill="#C85A28" opacity="0.4" />
              <circle cx="129" cy="98" r="5.5" fill="#C85A28" opacity="0.4" />
              <line x1="103" y1="105" x2="117" y2="105" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" />
            </>
          )}

          {activeMood === 'sluggish_heavy' && (
            <>
              <path d="M 96 91 Q 100 94.5 104 91" stroke="#23140E" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              <path d="M 116 91 Q 120 94.5 124 91" stroke="#23140E" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              <path d="M 102 107 Q 110 103.5 118 107" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
            </>
          )}

          {activeMood === 'dry_restless' && (
            <>
              <circle cx="100" cy="90" r="2.8" fill="#23140E" />
              <circle cx="120" cy="90" r="2.8" fill="#23140E" />
              <path d="M 95 83 Q 100 79.5 105 83" stroke="#23140E" strokeWidth="1.9" fill="none" />
              <path d="M 115 83 Q 120 79.5 125 83" stroke="#23140E" strokeWidth="1.9" fill="none" />
              <line x1="104" y1="105" x2="116" y2="105" stroke="#23140E" strokeWidth="1.9" strokeLinecap="round" />
            </>
          )}
        </svg>

        {/* Score & Pill Summary */}
        <div className="relative z-10 text-center -mt-1 space-y-2">
          <div className="flex items-baseline justify-center gap-1.5">
            <span className="font-serif-editorial text-3xl font-semibold text-[#17332A]">
              {activeOjas}
            </span>
            <span className="text-xs font-semibold text-[#5E7467]">/ 100 Ojas Vitality</span>
          </div>

          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${auraInfo.badgeBg}`}>
              <AuraIcon size={12} />
              {auraInfo.label}
            </span>
            <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#F6F1E9] text-[#17332A] border border-[#E6DFD3] capitalize">
              {moodLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Narrative Quote */}
      {statusNarrative && !previewMode && (
        <p className="text-xs text-[#17332A]/80 bg-[#F6F1E9] px-3.5 py-2.5 rounded-2xl border border-[#E6DFD3] leading-relaxed text-center italic">
          &ldquo;{statusNarrative}&rdquo;
        </p>
      )}

      {/* Interactive Preview Shift Pill Slider */}
      <div className="pt-2 border-t border-[#E6DFD3] space-y-2">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setPreviewMode(!previewMode)}
            className={`text-[11px] font-semibold px-3 py-1 rounded-full flex items-center gap-1.5 transition-all ${
              previewMode
                ? 'bg-[#17332A] text-[#F6F1E9] shadow-xs'
                : 'bg-[#F6F1E9] text-[#17332A] hover:bg-[#ECE5D8] border border-[#E6DFD3]'
            }`}
          >
            <Sliders size={12} />
            <span>{previewMode ? 'Reset to Live Avatar' : 'Preview Avatar Shift'}</span>
          </button>

          {onRetakeQuiz && (
            <button
              type="button"
              onClick={onRetakeQuiz}
              className="text-[11px] font-semibold text-[#C85A28] hover:underline flex items-center gap-1"
            >
              <Sparkles size={12} />
              <span>Prakriti Quiz</span>
            </button>
          )}
        </div>

        {previewMode && (
          <div className="bg-[#F6F1E9] p-3 rounded-2xl border border-[#E6DFD3] space-y-1.5 animate-fade-slide-up">
            <input
              type="range"
              min={0}
              max={100}
              value={shiftValue}
              onChange={(e) => setShiftValue(Number(e.target.value))}
              aria-label="Preview Avatar Shift"
              className="w-full accent-[#17332A] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-semibold text-[#5E7467]">
              <span>✨ Balanced Streak</span>
              <span>⚖️ Neutral</span>
              <span>🔥 Heavy / Heating</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
