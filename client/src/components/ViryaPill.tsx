import React from 'react';
import type { ViryaType } from '../types';

interface ViryaPillProps {
  virya: ViryaType;
  intensity?: number;
}

export const ViryaPill: React.FC<ViryaPillProps> = ({ virya, intensity = 1 }) => {
  if (virya === 'ushna') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FCF0EB] text-[#C85A28] border border-[#C85A28]/25">
        <span className="w-1.5 h-1.5 rounded-full bg-[#C85A28]" />
        Ushna · Heating{intensity > 1 ? ` +${intensity}` : ''}
      </span>
    );
  }

  if (virya === 'sheeta') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EAF4F6] text-[#1F6E7A] border border-[#1F6E7A]/25">
        <span className="w-1.5 h-1.5 rounded-full bg-[#1F6E7A]" />
        Sheeta · Cooling{intensity > 1 ? ` +${intensity}` : ''}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#F6F1E9] text-[#5E7467] border border-[#E6DFD3]">
      <span className="w-1.5 h-1.5 rounded-full bg-[#5E7467]/60" />
      Balanced Virya
    </span>
  );
};
