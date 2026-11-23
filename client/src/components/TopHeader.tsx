import React from 'react';
import { Sparkles } from 'lucide-react';

interface TopHeaderProps {
  foodCount: number | null;
  isOnline: boolean;
}

export const TopHeader: React.FC<TopHeaderProps> = ({ foodCount, isOnline }) => {
  return (
    <header className="sticky top-0 z-30 bg-[#2F5D50] text-[#FAF6F0] px-4 py-3 shadow-md backdrop-blur-sm">
      <div className="max-w-md mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#FAF6F0] p-1 flex items-center justify-center shadow-inner">
            <svg viewBox="0 0 512 512" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <path d="M 256 60 C 310 130 340 200 310 280 C 290 330 220 330 200 280 C 170 200 200 130 256 60 Z" fill="#D96B27" />
              <path d="M 235 230 C 160 150 75 190 90 300 C 105 350 200 340 245 270 Z" fill="#2F5D50" opacity="0.9" />
              <path d="M 277 230 C 352 150 437 190 422 300 C 407 350 312 340 267 270 Z" fill="#2F5D50" opacity="0.9" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-lg font-bold tracking-tight text-[#FAF6F0]">AyurScan</h1>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.2 bg-[#FAF6F0]/20 rounded text-[#FAF6F0]">
                PWA
              </span>
            </div>
            <p className="text-[11px] text-[#FAF6F0]/80">Ayurvedic Food & Body Guide</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs bg-[#1B3830]/60 px-2.5 py-1 rounded-full border border-white/10">
          <span
            className={`w-2 h-2 rounded-full ${
              isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
            }`}
          />
          <span className="text-[11px] font-medium text-[#FAF6F0]/90">
            {foodCount !== null ? `${foodCount} Foods` : 'Connecting...'}
          </span>
        </div>
      </div>
    </header>
  );
};
