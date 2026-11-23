import React from 'react';
import type { ViryaType } from '../types';

interface ViryaPillProps {
  virya: ViryaType;
  intensity?: number;
}

export const ViryaPill: React.FC<ViryaPillProps> = ({ virya, intensity = 1 }) => {
  if (virya === 'ushna') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#FDF0ED] text-[#D96B27] border border-[#D96B27]/30">
        <span className="w-1.5 h-1.5 rounded-full bg-[#D96B27] animate-pulse"></span>
        Ushna (Heating {intensity > 1 ? `+${intensity}` : ''})
      </span>
    );
  }

  if (virya === 'sheeta') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#E6F4F1] text-[#2B7A8B] border border-[#2B7A8B]/30">
        <span className="w-1.5 h-1.5 rounded-full bg-[#2B7A8B]"></span>
        Sheeta (Cooling {intensity > 1 ? `+${intensity}` : ''})
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F5EFE6] text-[#717171] border border-[#1B3830]/10">
      <span className="w-1.5 h-1.5 rounded-full bg-[#A8A29E]"></span>
      Neutral Virya
    </span>
  );
};
