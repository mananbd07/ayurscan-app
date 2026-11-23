import React from 'react';

interface DoshaBadgeProps {
  dosha: 'Vata' | 'Pitta' | 'Kapha';
  effect: number; // -2 to +2
}

export const DoshaBadge: React.FC<DoshaBadgeProps> = ({ dosha, effect }) => {
  let label = '';
  let colorClasses = '';

  if (effect < 0) {
    label = `${dosha} ↓`;
    colorClasses = 'bg-[#E7EFEA] text-[#2F5D50] border-[#80B89D]/40';
  } else if (effect > 0) {
    label = `${dosha} ↑`;
    colorClasses = 'bg-[#FDF0ED] text-[#D96B27] border-[#D96B27]/40';
  } else {
    label = `${dosha} =`;
    colorClasses = 'bg-[#F5EFE6] text-[#6B5B95] border-[#1B3830]/10';
  }

  return (
    <span
      className={`inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md border tracking-wide ${colorClasses}`}
      title={
        effect < 0
          ? `Pacifies ${dosha}`
          : effect > 0
          ? `Aggravates ${dosha}`
          : `Neutral for ${dosha}`
      }
    >
      {label}
    </span>
  );
};
