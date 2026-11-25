import React from 'react';
import { Home, UtensilsCrossed, History, User, Camera } from 'lucide-react';

export type NavTab = 'home' | 'foods' | 'history' | 'profile';

interface BottomNavProps {
  currentTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onQuickScan: () => void;
  thaliItemCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  onTabChange,
  onQuickScan,
  thaliItemCount
}) => {
  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pointer-events-none px-4 pb-3">
      <nav className="max-w-md mx-auto pointer-events-auto backdrop-blur-xl bg-white/90 border border-[#E6DFD3] rounded-full shadow-[0_14px_38px_rgba(23,51,42,0.13)] px-2 py-1.5 grid grid-cols-5 items-center">
        {/* Tab 1: Home */}
        <button
          type="button"
          onClick={() => onTabChange('home')}
          className={`flex flex-col items-center justify-center py-1 rounded-full transition-all active:scale-95 ${
            currentTab === 'home' ? 'text-[#17332A]' : 'text-[#5E7467]/75 hover:text-[#17332A]'
          }`}
        >
          <Home size={20} strokeWidth={currentTab === 'home' ? 2.4 : 1.8} />
          <span className={`text-[10px] mt-0.5 ${currentTab === 'home' ? 'font-bold' : 'font-medium'}`}>
            Home
          </span>
          {currentTab === 'home' && <span className="w-1 h-1 rounded-full bg-[#C85A28] mt-0.5" />}
        </button>

        {/* Tab 2: Foods */}
        <button
          type="button"
          onClick={() => onTabChange('foods')}
          className={`relative flex flex-col items-center justify-center py-1 rounded-full transition-all active:scale-95 ${
            currentTab === 'foods' ? 'text-[#17332A]' : 'text-[#5E7467]/75 hover:text-[#17332A]'
          }`}
        >
          <div className="relative">
            <UtensilsCrossed size={20} strokeWidth={currentTab === 'foods' ? 2.4 : 1.8} />
            {thaliItemCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 text-[9px] font-bold text-white bg-[#C85A28] rounded-full flex items-center justify-center shadow-xs tabular-nums">
                {thaliItemCount}
              </span>
            )}
          </div>
          <span className={`text-[10px] mt-0.5 ${currentTab === 'foods' ? 'font-bold' : 'font-medium'}`}>
            Foods
          </span>
          {currentTab === 'foods' && <span className="w-1 h-1 rounded-full bg-[#C85A28] mt-0.5" />}
        </button>

        {/* Raised Center Forest Scan Highlight */}
        <div className="flex flex-col items-center justify-center">
          <button
            type="button"
            onClick={onQuickScan}
            aria-label="Scan Meal"
            className="-mt-6 w-13 h-13 rounded-full bg-[#17332A] hover:bg-[#1f4438] text-[#F6F1E9] shadow-[0_8px_22px_rgba(23,51,42,0.35)] border-4 border-[#F6F1E9] flex items-center justify-center active:scale-95"
          >
            <Camera size={22} strokeWidth={2.2} />
          </button>
          <span className="text-[9px] font-bold text-[#17332A] mt-0.5">Scan</span>
        </div>

        {/* Tab 3: History */}
        <button
          type="button"
          onClick={() => onTabChange('history')}
          className={`flex flex-col items-center justify-center py-1 rounded-full transition-all active:scale-95 ${
            currentTab === 'history' ? 'text-[#17332A]' : 'text-[#5E7467]/75 hover:text-[#17332A]'
          }`}
        >
          <History size={20} strokeWidth={currentTab === 'history' ? 2.4 : 1.8} />
          <span className={`text-[10px] mt-0.5 ${currentTab === 'history' ? 'font-bold' : 'font-medium'}`}>
            History
          </span>
          {currentTab === 'history' && <span className="w-1 h-1 rounded-full bg-[#C85A28] mt-0.5" />}
        </button>

        {/* Tab 4: Profile */}
        <button
          type="button"
          onClick={() => onTabChange('profile')}
          className={`flex flex-col items-center justify-center py-1 rounded-full transition-all active:scale-95 ${
            currentTab === 'profile' ? 'text-[#17332A]' : 'text-[#5E7467]/75 hover:text-[#17332A]'
          }`}
        >
          <User size={20} strokeWidth={currentTab === 'profile' ? 2.4 : 1.8} />
          <span className={`text-[10px] mt-0.5 ${currentTab === 'profile' ? 'font-bold' : 'font-medium'}`}>
            Profile
          </span>
          {currentTab === 'profile' && <span className="w-1 h-1 rounded-full bg-[#C85A28] mt-0.5" />}
        </button>
      </nav>
    </div>
  );
};
