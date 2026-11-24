import React, { useState } from 'react';
import { Flame, Sparkles, Sliders, ShieldCheck } from 'lucide-react';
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
  healthyStreakDays = 1,
  statusNarrative,
  onRetakeQuiz
}) => {
  // Interactive preview simulator mode state
  const [previewMode, setPreviewMode] = useState<boolean>(false);
  const [simAura, setSimAura] = useState<typeof thermalAura>(thermalAura);
  const [simMood, setSimMood] = useState<typeof shortTermMood>(shortTermMood);
  const [simPhysique, setSimPhysique] = useState<number>(physiqueIndex);

  const activeAura = previewMode ? simAura : thermalAura;
  const activeMood = previewMode ? simMood : shortTermMood;
  const activePhysique = previewMode ? simPhysique : physiqueIndex;

  // Aura colors & glow animations
  const getAuraStyles = () => {
    switch (activeAura) {
      case 'hot':
        return {
          glow: '#D96B27',
          pulseClass: 'animate-ping opacity-30',
          ringColor: 'stroke-[#D96B27]',
          label: 'Hot / Ushna Load',
          pillBg: 'bg-red-100 text-red-800'
        };
      case 'warm':
        return {
          glow: '#F2C94C',
          pulseClass: 'animate-pulse opacity-40',
          ringColor: 'stroke-amber-400',
          label: 'Warming',
          pillBg: 'bg-amber-100 text-amber-800'
        };
      case 'cool':
        return {
          glow: '#2B7A8B',
          pulseClass: 'animate-pulse opacity-40',
          ringColor: 'stroke-[#2B7A8B]',
          label: 'Cooling / Sheeta',
          pillBg: 'bg-teal-100 text-teal-800'
        };
      default:
        return {
          glow: '#80B89D',
          pulseClass: 'animate-pulse opacity-30',
          ringColor: 'stroke-[#2F5D50]',
          label: 'Balanced Energy',
          pillBg: 'bg-[#E7EFEA] text-[#2F5D50]'
        };
    }
  };

  const auraInfo = getAuraStyles();

  // Dynamic torso curvature based on physiqueIndex (-10 to +10)
  // Base torso width: 50 + physiqueIndex * 1.5
  const torsoWidth = Math.max(38, Math.min(68, 52 + activePhysique * 1.4));

  return (
    <div className="bg-white rounded-3xl p-4 border border-[#1B3830]/10 shadow-sm space-y-3.5 relative overflow-hidden">
      {/* Top Details Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="font-bold text-sm text-[#1B3830]">
              {userName}&apos;s Ayurvedic Avatar
            </h3>
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[#FAF6F0] text-[#D96B27] border border-[#D96B27]/30 capitalize">
              {prakritiPrimary}
            </span>
          </div>
          <p className="text-[11px] text-[#1B3830]/70 mt-0.5">
            48h Thermal Aura: <strong className="capitalize">{activeAura}</strong> • Streak:{' '}
            <strong className="text-[#2F5D50]">{healthyStreakDays} days</strong>
          </p>
        </div>

        <button
          onClick={() => setPreviewMode(!previewMode)}
          className={`px-2 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-colors border ${
            previewMode
              ? 'bg-[#D96B27] text-white border-[#D96B27]'
              : 'bg-[#FAF6F0] text-[#1B3830]/70 border-[#1B3830]/10 hover:bg-[#E7EFEA]'
          }`}
        >
          <Sliders size={12} />
          <span>{previewMode ? 'Exit Test' : 'Test Shift'}</span>
        </button>
      </div>

      {/* Hero Visual: Parametric 60-FPS SVG Animated Avatar */}
      <div className="relative flex flex-col items-center justify-center py-2">
        {/* Glowing Aura Outer Ripple */}
        <div
          className={`absolute w-44 h-44 rounded-full filter blur-xl ${auraInfo.pulseClass}`}
          style={{ backgroundColor: auraInfo.glow }}
        />

        {/* SVG Avatar Graphic */}
        <svg
          viewBox="0 0 200 200"
          className="w-40 h-40 relative z-10 transition-all duration-300"
        >
          <defs>
            <linearGradient id="avatarSkin" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#FFDFC4" />
              <stop offset="100%" stop-color="#F0B58D" />
            </linearGradient>
            <linearGradient id="robes" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#2F5D50" />
              <stop offset="100%" stop-color="#1B3830" />
            </linearGradient>
          </defs>

          {/* Ojas Energy Ring (0-100) */}
          <circle
            cx="100"
            cy="100"
            r="88"
            fill="none"
            stroke="#1B3830"
            strokeWidth="3"
            strokeOpacity="0.08"
          />
          <circle
            cx="100"
            cy="100"
            r="88"
            fill="none"
            className={auraInfo.ringColor}
            strokeWidth="3.5"
            strokeDasharray={2 * Math.PI * 88}
            strokeDashoffset={2 * Math.PI * 88 * (1 - ojasScore / 100)}
            strokeLinecap="round"
            transform="rotate(-90 100 100)"
          />

          {/* Shoulders & Robes (Morphs with physiqueIndex) */}
          <path
            d={`M ${100 - torsoWidth} 175 Q 100 145 ${100 + torsoWidth} 175 L ${
              100 + torsoWidth + 8
            } 200 L ${100 - torsoWidth - 8} 200 Z`}
            fill="url(#robes)"
          />

          {/* Neck */}
          <rect x="94" y="115" width="12" height="15" rx="3" fill="url(#avatarSkin)" />

          {/* Head */}
          <circle cx="100" cy="85" r="32" fill="url(#avatarSkin)" />

          {/* Hair / Topknot */}
          <path
            d="M 72 80 C 72 50 128 50 128 80 C 122 65 78 65 72 80 Z"
            fill="#2C1810"
          />
          <circle cx="100" cy="50" r="10" fill="#2C1810" />

          {/* Face Elements depending on activeMood */}
          {activeMood === 'radiant' && (
            <>
              {/* Smiling Eyes */}
              <path d="M 87 82 Q 91 78 95 82" stroke="#2C1810" strokeWidth="2.2" fill="none" />
              <path d="M 105 82 Q 109 78 113 82" stroke="#2C1810" strokeWidth="2.2" fill="none" />
              {/* Smile */}
              <path d="M 91 97 Q 100 106 109 97" stroke="#2C1810" strokeWidth="2.2" fill="none" />
              {/* Golden Tilak */}
              <circle cx="100" cy="72" r="2.5" fill="#D96B27" />
            </>
          )}

          {activeMood === 'balanced' && (
            <>
              {/* Peaceful Eyes */}
              <path d="M 87 83 Q 91 80 95 83" stroke="#2C1810" strokeWidth="2" fill="none" />
              <path d="M 105 83 Q 109 80 113 83" stroke="#2C1810" strokeWidth="2" fill="none" />
              {/* Gentle Smile */}
              <path d="M 93 96 Q 100 102 107 96" stroke="#2C1810" strokeWidth="2" fill="none" />
              {/* Tilak */}
              <circle cx="100" cy="72" r="2" fill="#D96B27" opacity="0.8" />
            </>
          )}

          {activeMood === 'warm_agitated' && (
            <>
              {/* Open Alert Eyes & Furrowed Brows */}
              <path d="M 86 78 L 95 82" stroke="#2C1810" strokeWidth="2" fill="none" />
              <path d="M 114 78 L 105 82" stroke="#2C1810" strokeWidth="2" fill="none" />
              <circle cx="91" cy="84" r="2.5" fill="#2C1810" />
              <circle cx="109" cy="84" r="2.5" fill="#2C1810" />
              {/* Rosy Cheeks (Pitta heat) */}
              <circle cx="83" cy="91" r="5" fill="#E0533C" opacity="0.45" />
              <circle cx="117" cy="91" r="5" fill="#E0533C" opacity="0.45" />
              {/* Straight Mouth */}
              <line x1="94" y1="97" x2="106" y2="97" stroke="#2C1810" strokeWidth="2" />
            </>
          )}

          {activeMood === 'sluggish_heavy' && (
            <>
              {/* Heavy Drowsy Eyelids */}
              <path d="M 87 84 Q 91 87 95 84" stroke="#2C1810" strokeWidth="2.2" fill="none" />
              <path d="M 105 84 Q 109 87 113 84" stroke="#2C1810" strokeWidth="2.2" fill="none" />
              {/* Slightly drooped mouth */}
              <path d="M 93 99 Q 100 96 107 99" stroke="#2C1810" strokeWidth="2" fill="none" />
            </>
          )}

          {activeMood === 'dry_restless' && (
            <>
              {/* Wide Alert Vata Eyes */}
              <circle cx="91" cy="82" r="3" fill="#2C1810" />
              <circle cx="109" cy="82" r="3" fill="#2C1810" />
              {/* High eyebrows */}
              <path d="M 86 76 Q 91 73 96 76" stroke="#2C1810" strokeWidth="1.8" fill="none" />
              <path d="M 104 76 Q 109 73 114 76" stroke="#2C1810" strokeWidth="1.8" fill="none" />
              <line x1="95" y1="97" x2="105" y2="97" stroke="#2C1810" strokeWidth="1.8" />
            </>
          )}
        </svg>

        {/* Central Vitality (Ojas) Badge */}
        <div className="mt-1 flex items-center gap-2">
          <span className="text-xs font-bold text-[#1B3830]">
            Vitality (Ojas): <strong className="text-[#2F5D50]">{ojasScore}/100</strong>
          </span>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${auraInfo.pillBg}`}>
            {auraInfo.label}
          </span>
        </div>
      </div>

      {/* Narrative Status Line */}
      {statusNarrative && !previewMode && (
        <p className="text-[11px] text-[#1B3830]/80 bg-[#FAF6F0] p-2.5 rounded-2xl italic border border-[#1B3830]/5 text-center leading-relaxed">
          &ldquo;{statusNarrative}&rdquo;
        </p>
      )}

      {/* Interactive Avatar Test Panel (Demonstrates State Machine Without Dirtying DB) */}
      {previewMode && (
        <div className="bg-[#FAF6F0] p-3 rounded-2xl border border-[#D96B27]/30 space-y-2.5 animate-in fade-in duration-150">
          <div className="flex items-center justify-between text-xs font-bold text-[#D96B27]">
            <span>Avatar State Simulator</span>
            <span className="text-[10px] text-gray-500 font-normal">Preview Only</span>
          </div>

          <div className="grid grid-cols-4 gap-1 text-[10px]">
            <button
              onClick={() => {
                setSimAura('balanced');
                setSimMood('radiant');
                setSimPhysique(0);
              }}
              className="p-1 bg-white hover:bg-emerald-50 rounded-lg text-emerald-800 font-semibold border"
            >
              Radiant
            </button>
            <button
              onClick={() => {
                setSimAura('hot');
                setSimMood('warm_agitated');
                setSimPhysique(4);
              }}
              className="p-1 bg-white hover:bg-red-50 rounded-lg text-red-800 font-semibold border"
            >
              Pitta Heat
            </button>
            <button
              onClick={() => {
                setSimAura('cool');
                setSimMood('sluggish_heavy');
                setSimPhysique(7);
              }}
              className="p-1 bg-white hover:bg-teal-50 rounded-lg text-teal-800 font-semibold border"
            >
              Kapha Load
            </button>
            <button
              onClick={() => {
                setSimAura('balanced');
                setSimMood('dry_restless');
                setSimPhysique(-3);
              }}
              className="p-1 bg-white hover:bg-purple-50 rounded-lg text-purple-800 font-semibold border"
            >
              Vata Dry
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
