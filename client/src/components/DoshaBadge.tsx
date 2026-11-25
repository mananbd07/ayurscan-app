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
    colorClasses = 'bg-[#EDF4F0] text-[#17332A] border-[#5E7467]/30';
  } else if (effect > 0) {
    label = `${dosha} ↑`;
    colorClasses = 'bg-[#FCF0EB] text-[#C85A28] border-[#C85A28]/30';
  } else {
    label = `${dosha} =`;
    colorClasses = 'bg-[#F6F1E9] text-[#5E7467] border-[#E6DFD3]';
  }

  return (
    <span
      className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full border tracking-wide ${colorClasses}`}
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
