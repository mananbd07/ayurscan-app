import React from 'react';
import { Smartphone } from 'lucide-react';
import { isCapacitorNative } from '../lib/api';

interface TopHeaderProps {
  foodCount: number | null;
  isOnline: boolean;
  visionConfigured?: boolean;
  onOpenInstall?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  foodCount,
  isOnline,
  visionConfigured,
  onOpenInstall
}) => {
  const isNative = isCapacitorNative();

  return (
    <header className="lg:hidden sticky top-0 z-30 bg-[#F6F1E9]/85 backdrop-blur-xl border-b border-[#E6DFD3] px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-[#17332A] p-1.5 flex items-center justify-center shadow-sm shrink-0">
            <svg viewBox="0 0 512 512" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <path d="M 256 60 C 310 130 340 200 310 280 C 290 330 220 330 200 280 C 170 200 200 130 256 60 Z" fill="#C85A28" />
              <path d="M 235 230 C 160 150 75 190 90 300 C 105 350 200 340 245 270 Z" fill="#F6F1E9" opacity="0.92" />
              <path d="M 277 230 C 352 150 437 190 422 300 C 407 350 312 340 267 270 Z" fill="#F6F1E9" opacity="0.92" />
            </svg>
          </div>
          <div className="min-w-0">
            <h1 className="font-serif-editorial text-xl font-semibold tracking-tight text-[#17332A] leading-none">
              AyurScan
            </h1>
            <p className="text-[10px] font-medium text-[#5E7467] mt-0.5 tracking-wide uppercase truncate">
              Ayurvedic Intelligence
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isNative && onOpenInstall && (
            <button
              type="button"
              onClick={onOpenInstall}
              className="flex items-center gap-1 text-[11px] font-bold bg-[#17332A] hover:bg-[#22473b] text-[#F6F1E9] px-2.5 py-1 rounded-full shadow-xs active:scale-95 transition-all"
            >
              <Smartphone size={12} className="text-[#C85A28]" />
              <span>Get App</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 text-[11px] bg-white px-2.5 py-1 rounded-full border border-[#E6DFD3] shadow-[0_2px_10px_rgb(23,51,42,0.03)]">
            <span
              className={`w-2 h-2 rounded-full ${
                isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              }`}
            />
            <span className="font-semibold text-[#17332A]">
              {foodCount !== null ? `${foodCount}` : 'Sync'}
              <span className="hidden sm:inline"> Foods</span>
            </span>
            {visionConfigured && (
              <span className="text-[9px] font-bold text-[#C85A28] border-l border-[#E6DFD3] pl-1.5">
                AI
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
