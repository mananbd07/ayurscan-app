import React, { useState } from 'react';
import { Sparkles, Flame, Snowflake, Leaf, Eye } from 'lucide-react';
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

type SimPreset = 'streak' | 'live' | 'overload';

const PRANA_PARTICLES = [
  { left: '22%', bottom: '28%', delay: '0s', duration: '3.0s', size: 6 },
  { left: '76%', bottom: '24%', delay: '0.7s', duration: '3.4s', size: 5 },
  { left: '34%', bottom: '18%', delay: '1.3s', duration: '2.9s', size: 4 },
  { left: '66%', bottom: '32%', delay: '1.9s', duration: '3.6s', size: 6 },
  { left: '50%', bottom: '15%', delay: '2.3s', duration: '3.1s', size: 4 }
];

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
  const [simPreset, setSimPreset] = useState<SimPreset>('live');
  const [shiftValue, setShiftValue] = useState<number>(15); // 0 = Sattvic Streak ... 100 = Heavy/Heating Overload

  const previewMode = simPreset !== 'live';

  const handleSelectPreset = (preset: SimPreset) => {
    setSimPreset(preset);
    if (preset === 'streak') setShiftValue(15);
    if (preset === 'overload') setShiftValue(90);
  };

  // Derive preview state smoothly from slider
  const getSimulatedState = (val: number) => {
    if (val <= 28) {
      return {
        aura: 'balanced' as const,
        mood: 'radiant' as const,
        ojas: 92,
        physique: -2.2
      };
    }
    if (val <= 52) {
      return {
        aura: 'cool' as const,
        mood: 'balanced' as const,
        ojas: 79,
        physique: 0
      };
    }
    if (val <= 76) {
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
  const activeOjas = Math.max(0, Math.min(100, previewMode ? sim.ojas : ojasScore));
  const activePhysique = previewMode ? sim.physique : physiqueIndex;

  const getAuraStyles = () => {
    switch (activeAura) {
      case 'hot':
        return {
          outerBg: 'rgba(200, 90, 40, 0.28)',
          innerBg: 'rgba(200, 90, 40, 0.42)',
          gradientStart: '#D97724',
          gradientEnd: '#C85A28',
          particleColor: '#C85A28',
          pulseDuration: '2.4s',
          badgeBg: 'bg-[#FCF0EB] text-[#C85A28] border-[#C85A28]/30',
          label: 'Ushna · Elevated Heat',
          icon: Flame
        };
      case 'warm':
        return {
          outerBg: 'rgba(217, 119, 36, 0.24)',
          innerBg: 'rgba(184, 131, 38, 0.34)',
          gradientStart: '#B88326',
          gradientEnd: '#D97724',
          particleColor: '#D97724',
          pulseDuration: '2.9s',
          badgeBg: 'bg-[#FDF6E7] text-[#9E6E1B] border-[#B88326]/35',
          label: 'Warming Amber Aura',
          icon: Flame
        };
      case 'cool':
        return {
          outerBg: 'rgba(31, 110, 122, 0.22)',
          innerBg: 'rgba(31, 110, 122, 0.34)',
          gradientStart: '#38919E',
          gradientEnd: '#1F6E7A',
          particleColor: '#1F6E7A',
          pulseDuration: '4.1s',
          badgeBg: 'bg-[#EAF4F6] text-[#1F6E7A] border-[#1F6E7A]/30',
          label: 'Sheeta · Glacier Cool',
          icon: Snowflake
        };
      default:
        return {
          outerBg: 'rgba(47, 93, 80, 0.18)',
          innerBg: 'rgba(184, 131, 38, 0.24)',
          gradientStart: '#2F5D50',
          gradientEnd: '#B88326',
          particleColor: '#B88326',
          pulseDuration: '3.6s',
          badgeBg: 'bg-[#EDF4F0] text-[#17332A] border-[#2F5D50]/30',
          label: 'Sattvic Equilibrium',
          icon: Leaf
        };
    }
  };

  const auraInfo = getAuraStyles();
  const AuraIcon = auraInfo.icon;

  // Dynamic torso curvature & posture offset from physiqueIndex (-10 to +10)
  const torsoWidth = Math.max(40, Math.min(68, 51 + activePhysique * 1.45));
  const postureLift = Math.max(-4, Math.min(4, -activePhysique * 0.35));
  const moodLabel = activeMood.replace('_', ' ');
  const ojasRadius = 90;
  const ojasCircumference = 2 * Math.PI * ojasRadius;
  const ojasOffset = ojasCircumference * (1 - activeOjas / 100);
  const showPranaParticles = activeOjas >= 75;

  return (
    <div className="bg-white/95 backdrop-blur-xs rounded-[28px] p-5 border border-[#E6DFD3] shadow-[0_10px_34px_rgb(23,51,42,0.05)] flex flex-col justify-between space-y-4 relative overflow-hidden">
      {/* Ambient Radial Canopy Wash */}
      <div
        className="absolute -top-24 -right-24 w-64 h-64 rounded-full pointer-events-none blur-3xl opacity-50 transition-colors duration-500"
        style={{ backgroundColor: auraInfo.outerBg }}
      />
      <div
        className="absolute -bottom-24 -left-24 w-56 h-56 rounded-full pointer-events-none blur-3xl opacity-35 transition-colors duration-500"
        style={{ backgroundColor: auraInfo.innerBg }}
      />

      {/* Top Metadata Header */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#5E7467]">
              Body Vitality Twin
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F6F1E9] text-[#17332A] border border-[#E6DFD3] capitalize">
              {prakritiPrimary} Prakriti
            </span>
            {previewMode && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FCF0EB] text-[#C85A28] border border-[#C85A28]/30 inline-flex items-center gap-1 animate-fade-slide-up">
                <Eye size={10} />
                <span>Previewing</span>
              </span>
            )}
          </div>
          <h3 className="font-serif-editorial text-xl font-semibold text-[#17332A] mt-0.5">
            {userName}&apos;s Aura
          </h3>
        </div>

        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F6F1E9] text-[#17332A] border border-[#E6DFD3] tabular-nums shrink-0">
          {healthyStreakDays}d Streak
        </span>
      </div>

      {/* Concentric Sacred-Geometry Avatar Stage */}
      <div className="relative flex flex-col items-center justify-center py-2">
        {/* Multi-layer Radial Thermal Aura */}
        <div
          className="absolute w-56 h-56 rounded-full blur-2xl animate-aura-pulse pointer-events-none transition-colors duration-500"
          style={{
            backgroundColor: auraInfo.outerBg,
            animationDuration: auraInfo.pulseDuration
          }}
        />
        <div
          className="absolute w-40 h-40 rounded-full blur-xl animate-aura-pulse pointer-events-none transition-colors duration-500"
          style={{
            backgroundColor: auraInfo.innerBg,
            animationDelay: '0.8s',
            animationDuration: auraInfo.pulseDuration
          }}
        />

        {/* Rising Prana Light Particles when Ojas >= 75 */}
        {showPranaParticles && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
            {PRANA_PARTICLES.map((p, idx) => (
              <span
                key={idx}
                className="absolute rounded-full animate-float-particle"
                style={{
                  left: p.left,
                  bottom: p.bottom,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  backgroundColor: auraInfo.particleColor,
                  boxShadow: `0 0 8px ${auraInfo.particleColor}`,
                  animationDelay: p.delay,
                  animationDuration: p.duration
                }}
              />
            ))}
          </div>
        )}

        {/* Rotating Sacred-Geometry Lotus Mandala Line Art */}
        <svg
          viewBox="0 0 240 240"
          className="w-60 h-60 absolute pointer-events-none opacity-[0.075] animate-slow-spin"
          aria-hidden="true"
        >
          <g stroke="#17332A" strokeWidth="1.1" fill="none">
            <circle cx="120" cy="120" r="112" strokeDasharray="3 5" />
            <circle cx="120" cy="120" r="98" />
            {[0, 30, 60, 90, 120, 150].map((deg) => (
              <ellipse
                key={deg}
                cx="120"
                cy="120"
                rx="106"
                ry="34"
                transform={`rotate(${deg} 120 120)`}
              />
            ))}
          </g>
        </svg>

        {/* Expressive Parametric Avatar + Circular Ojas Vitality Arc */}
        <div className="relative z-10">
          <svg viewBox="0 0 220 220" className="w-52 h-52 transition-all duration-300">
            <defs>
              <linearGradient id="editorialSkin" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFE4CD" />
                <stop offset="100%" stopColor="#E6A97E" />
              </linearGradient>
              <linearGradient id="editorialSkinShadow" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#DDA074" />
                <stop offset="100%" stopColor="#C8875B" />
              </linearGradient>
              <linearGradient id="editorialRobes" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#234B3E" />
                <stop offset="100%" stopColor="#0F231C" />
              </linearGradient>
              <linearGradient id="ojasArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={auraInfo.gradientStart} />
                <stop offset="100%" stopColor={auraInfo.gradientEnd} />
              </linearGradient>
            </defs>

            {/* Outer Precision Dotted Guide */}
            <circle
              cx="110"
              cy="110"
              r="98"
              fill="none"
              stroke="#E6DFD3"
              strokeWidth="1"
              strokeDasharray="2 6"
            />

            {/* Ojas Score Circular Track & Gradient Arc */}
            <circle
              cx="110"
              cy="110"
              r={ojasRadius}
              fill="none"
              stroke="#EFE7D8"
              strokeWidth="5.5"
            />
            <circle
              cx="110"
              cy="110"
              r={ojasRadius}
              fill="none"
              stroke="url(#ojasArcGrad)"
              strokeWidth="5.5"
              strokeDasharray={ojasCircumference}
              strokeDashoffset={ojasOffset}
              strokeLinecap="round"
              transform="rotate(-90 110 110)"
              className="transition-all duration-500"
            />

            {/* Character Breathing Group */}
            <g className="animate-breathe" style={{ transform: `translateY(${postureLift}px)` }}>
              {/* Torso & Flowing Angavastram Robes (apex y=136 connects seamlessly behind neck y=121..141) */}
              <path
                d={`M ${110 - torsoWidth} 186 Q 110 86 ${110 + torsoWidth} 186 L ${
                  110 + torsoWidth + 7
                } 200 Q 110 208 ${110 - torsoWidth - 7} 200 Z`}
                fill="url(#editorialRobes)"
                className="transition-all duration-300"
              />
              {/* Subtle Collarbone Fold & Angavastram Sash */}
              <path
                d={`M ${110 - torsoWidth * 0.48} 156 Q 110 176 ${110 + torsoWidth * 0.48} 156`}
                fill="none"
                stroke="#C85A28"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.92"
              />
              <path
                d={`M ${110 - torsoWidth * 0.24} 148 Q 110 160 ${110 + torsoWidth * 0.24} 148`}
                fill="none"
                stroke="#B88326"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.72"
              />

              {/* Ears */}
              <ellipse cx="75.5" cy="95" rx="4.2" ry="6.5" fill="url(#editorialSkinShadow)" />
              <ellipse cx="144.5" cy="95" rx="4.2" ry="6.5" fill="url(#editorialSkinShadow)" />

              {/* Neck + Subtle Chin Shadow */}
              <rect x="102" y="121" width="16" height="20" rx="6" fill="url(#editorialSkin)" />
              <path d="M 102 125 Q 110 130 118 125 L 118 129 Q 110 133 102 129 Z" fill="rgba(166, 98, 60, 0.24)" />

              {/* Head */}
              <circle cx="110" cy="92" r="34.5" fill="url(#editorialSkin)" />

              {/* Hair Crown & Topknot */}
              <path d="M 76.5 87 C 76.5 52 143.5 52 143.5 87 C 135 68 85 68 76.5 87 Z" fill="#23140E" />
              <circle cx="110" cy="52" r="10.5" fill="#23140E" />
              <path d="M 102 52 Q 110 47 118 52" stroke="#B88326" strokeWidth="1.4" fill="none" opacity="0.7" />

              {/* Expressions by Short-Term Mood */}
              {activeMood === 'radiant' && (
                <>
                  <path d="M 94 84 Q 100 80 105 84" stroke="#23140E" strokeWidth="1.6" strokeLinecap="round" fill="none" />
                  <path d="M 115 84 Q 120 80 126 84" stroke="#23140E" strokeWidth="1.6" strokeLinecap="round" fill="none" />
                  <path d="M 95 90 Q 100 85 105 90" stroke="#23140E" strokeWidth="2.3" strokeLinecap="round" fill="none" />
                  <path d="M 115 90 Q 120 85 125 90" stroke="#23140E" strokeWidth="2.3" strokeLinecap="round" fill="none" />
                  <circle cx="91" cy="97" r="4.5" fill="#C85A28" opacity="0.22" />
                  <circle cx="129" cy="97" r="4.5" fill="#C85A28" opacity="0.22" />
                  <path d="M 100 104 Q 110 113 120 104" stroke="#23140E" strokeWidth="2.3" strokeLinecap="round" fill="none" />
                  <circle cx="110" cy="77" r="2.7" fill="#C85A28" />
                </>
              )}

              {activeMood === 'balanced' && (
                <>
                  <path d="M 94 84 Q 100 81.5 105 84" stroke="#23140E" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                  <path d="M 115 84 Q 120 81.5 126 84" stroke="#23140E" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                  <path d="M 95 91 Q 100 87 105 91" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
                  <path d="M 115 91 Q 120 87 125 91" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
                  <path d="M 102 105 Q 110 110.5 118 105" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
                  <circle cx="110" cy="77" r="2.3" fill="#B88326" />
                </>
              )}

              {activeMood === 'warm_agitated' && (
                <>
                  <path d="M 94 83 L 105 87.5" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
                  <path d="M 126 83 L 115 87.5" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
                  <circle cx="100" cy="92" r="2.6" fill="#23140E" />
                  <circle cx="120" cy="92" r="2.6" fill="#23140E" />
                  <circle cx="90" cy="99" r="5.5" fill="#C85A28" opacity="0.42" />
                  <circle cx="130" cy="99" r="5.5" fill="#C85A28" opacity="0.42" />
                  <path d="M 103 107 Q 110 104 117 107" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
                </>
              )}

              {activeMood === 'sluggish_heavy' && (
                <>
                  <line x1="95" y1="86" x2="105" y2="87" stroke="#23140E" strokeWidth="1.6" strokeLinecap="round" />
                  <line x1="115" y1="87" x2="125" y2="86" stroke="#23140E" strokeWidth="1.6" strokeLinecap="round" />
                  <path d="M 95 92 Q 100 95.5 105 92" stroke="#23140E" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                  <path d="M 115 92 Q 120 95.5 125 92" stroke="#23140E" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                  <path d="M 102 108 Q 110 104.5 118 108" stroke="#23140E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
                </>
              )}

              {activeMood === 'dry_restless' && (
                <>
                  <circle cx="100" cy="91" r="2.8" fill="#23140E" />
                  <circle cx="120" cy="91" r="2.8" fill="#23140E" />
                  <path d="M 95 83.5 Q 100 79.5 105 83.5" stroke="#23140E" strokeWidth="1.9" fill="none" />
                  <path d="M 115 83.5 Q 120 79.5 125 83.5" stroke="#23140E" strokeWidth="1.9" fill="none" />
                  <line x1="103" y1="106" x2="117" y2="106" stroke="#23140E" strokeWidth="1.9" strokeLinecap="round" />
                </>
              )}
            </g>
          </svg>

          {/* Precision Ojas Score Pill anchored below gauge arc */}
          <div className="flex justify-center -mt-4">
            <div className="bg-white border border-[#E6DFD3] px-3.5 py-1 rounded-full shadow-sm flex items-baseline gap-1.5">
              <span className="font-serif-editorial text-2xl font-semibold text-[#17332A] tabular-nums leading-none">
                {activeOjas}
              </span>
              <span className="text-[11px] font-bold text-[#5E7467] tabular-nums">/ 100 Ojas</span>
            </div>
          </div>
        </div>

        {/* Aura & Mood Summary Badges */}
        <div className="relative z-10 flex items-center justify-center gap-1.5 flex-wrap mt-3">
          <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full border ${auraInfo.badgeBg}`}>
            <AuraIcon size={12} />
            <span>{auraInfo.label}</span>
          </span>
          <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#F6F1E9] text-[#17332A] border border-[#E6DFD3] capitalize">
            {moodLabel}
          </span>
        </div>
      </div>

      {/* Narrative Quote */}
      {statusNarrative && !previewMode && (
        <p className="relative z-10 text-xs text-[#17332A]/85 bg-[#F6F1E9] px-3.5 py-2.5 rounded-2xl border border-[#E6DFD3] leading-relaxed text-center italic">
          &ldquo;{statusNarrative}&rdquo;
        </p>
      )}

      {/* 3-State "Simulate Body Shift" Segmented Control + Slider */}
      <div className="relative z-10 pt-3 border-t border-[#E6DFD3] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5E7467]">
            Simulate Body Shift
          </span>
          {onRetakeQuiz && (
            <button
              type="button"
              onClick={onRetakeQuiz}
              className="text-[11px] font-semibold text-[#C85A28] hover:underline flex items-center gap-1 active:scale-95"
            >
              <Sparkles size={12} />
              <span>Prakriti Quiz</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1 bg-[#F6F1E9] p-1 rounded-2xl border border-[#E6DFD3]">
          <button
            type="button"
            onClick={() => handleSelectPreset('streak')}
            className={`py-1.5 px-2 rounded-xl text-[10px] font-bold transition-all active:scale-[0.98] ${
              simPreset === 'streak'
                ? 'bg-[#2F5D50] text-white shadow-xs'
                : 'text-[#5E7467] hover:text-[#17332A]'
            }`}
          >
            7d Sattvic Streak
          </button>

          <button
            type="button"
            onClick={() => handleSelectPreset('live')}
            className={`py-1.5 px-2 rounded-xl text-[10px] font-bold transition-all active:scale-[0.98] ${
              simPreset === 'live'
                ? 'bg-[#17332A] text-[#F6F1E9] shadow-xs'
                : 'text-[#5E7467] hover:text-[#17332A]'
            }`}
          >
            Live State
          </button>

          <button
            type="button"
            onClick={() => handleSelectPreset('overload')}
            className={`py-1.5 px-2 rounded-xl text-[10px] font-bold transition-all active:scale-[0.98] ${
              simPreset === 'overload'
                ? 'bg-[#C85A28] text-white shadow-xs'
                : 'text-[#5E7467] hover:text-[#17332A]'
            }`}
          >
            Heavy / Heating
          </button>
        </div>

        {previewMode && (
          <div className="bg-[#F6F1E9] p-3 rounded-2xl border border-[#E6DFD3] space-y-1.5 animate-fade-slide-up">
            <input
              type="range"
              min={0}
              max={100}
              value={shiftValue}
              onChange={(e) => {
                const v = Number(e.target.value);
                setShiftValue(v);
                setSimPreset(v >= 55 ? 'overload' : 'streak');
              }}
              aria-label="Simulate Body Shift Slider"
              className="w-full accent-[#17332A] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-semibold text-[#5E7467]">
              <span>Sattvic Streak</span>
              <span>Neutral Cool</span>
              <span>Heavy Overload</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
