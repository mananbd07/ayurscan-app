import React, { useState, useEffect, useRef } from 'react';
import {
  Home,
  UtensilsCrossed,
  History,
  User,
  Camera,
  Calendar,
  Sparkles,
  Smartphone
} from 'lucide-react';
import { TopHeader } from './components/TopHeader';
import { BottomNav, type NavTab } from './components/BottomNav';
import { InstallPrompt } from './components/InstallPrompt';
import { ToastProvider } from './components/Toast';
import { HomePage } from './pages/HomePage';
import { FoodsPage } from './pages/FoodsPage';
import { HistoryPage } from './pages/HistoryPage';
import { ProfilePage } from './pages/ProfilePage';
import { getHealth, getFoods, getAuthMe, getTodayDashboard, isCapacitorNative } from './lib/api';
import type { FoodItem, AvatarStateRecord, UserRecord } from './types';

interface ThaliItem {
  food: FoodItem;
  quantity: number;
}

const AppShell: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<NavTab>('home');
  const [foodCount, setFoodCount] = useState<number | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [visionConfigured, setVisionConfigured] = useState<boolean>(false);
  const [allFoods, setAllFoods] = useState<FoodItem[]>([]);
  const [thali, setThali] = useState<ThaliItem[]>([]);
  const [avatarState, setAvatarState] = useState<AvatarStateRecord | null>(null);
  const [user, setUser] = useState<UserRecord | null>(null);
  const [showInstallModal, setShowInstallModal] = useState<boolean>(false);
  const [rituInfo, setRituInfo] = useState<{
    sanskrit_name?: string;
    hindi_name?: string;
    temp_celsius?: number | null;
    city?: string;
  } | null>(null);

  const scannerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const [healthRes, foodsRes, authRes, dashRes] = await Promise.all([
          getHealth().catch(() => null),
          getFoods().catch(() => []),
          getAuthMe().catch(() => null),
          getTodayDashboard().catch(() => null)
        ]);

        if (active) {
          if (healthRes) {
            setFoodCount(healthRes.food_count);
            setIsOnline(healthRes.ok);
            setVisionConfigured(Boolean(healthRes.vision_ai_configured));
          }
          if (foodsRes) {
            setAllFoods(foodsRes);
          }
          if (authRes) {
            setUser(authRes.user);
            setAvatarState(authRes.avatar_state);
          }
          if (dashRes?.ritu) {
            setRituInfo(dashRes.ritu);
          }
        }
      } catch (err) {
        console.warn('Init error:', err);
      }
    }

    initialize();
  }, []);

  const totalThaliCount = thali.reduce((sum, item) => sum + item.quantity, 0);

  const jumpToScanner = () => {
    setCurrentTab('home');
    setTimeout(() => {
      scannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const navItems = [
    { id: 'home' as NavTab, label: 'Home', icon: Home },
    { id: 'foods' as NavTab, label: 'Foods & Thali', icon: UtensilsCrossed, badge: totalThaliCount },
    { id: 'history' as NavTab, label: 'History', icon: History },
    { id: 'profile' as NavTab, label: 'Profile', icon: User }
  ];

  return (
    <div className="min-h-screen flex flex-col font-sans text-[#17332A]">
      {/* Mobile Header + Install Banner */}
      <TopHeader
        foodCount={foodCount}
        isOnline={isOnline}
        visionConfigured={visionConfigured}
        onOpenInstall={() => setShowInstallModal(true)}
      />
      <InstallPrompt
        isOpen={showInstallModal}
        onOpen={() => setShowInstallModal(true)}
        onClose={() => setShowInstallModal(false)}
      />

      {/* Main Responsive Shell */}
      <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:py-6 flex gap-7 items-start">
        {/* Desktop / Laptop Left Glass Sidebar Navigation (lg: and wider) */}
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 flex-col justify-between sticky top-6 h-[calc(100vh-3rem)] bg-white/85 backdrop-blur-xl border border-[#E6DFD3] rounded-[28px] p-5 shadow-[0_10px_34px_rgb(23,51,42,0.05)]">
          {/* Top Brand + Nav Links */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-1">
              <div className="w-10 h-10 rounded-2xl bg-[#17332A] p-1.5 flex items-center justify-center shadow-sm shrink-0">
                <svg viewBox="0 0 512 512" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                  <path d="M 256 60 C 310 130 340 200 310 280 C 290 330 220 330 200 280 C 170 200 200 130 256 60 Z" fill="#C85A28" />
                  <path d="M 235 230 C 160 150 75 190 90 300 C 105 350 200 340 245 270 Z" fill="#F6F1E9" opacity="0.92" />
                  <path d="M 277 230 C 352 150 437 190 422 300 C 407 350 312 340 267 270 Z" fill="#F6F1E9" opacity="0.92" />
                </svg>
              </div>
              <div>
                <h1 className="font-serif-editorial text-2xl font-semibold tracking-tight text-[#17332A] leading-none">
                  AyurScan
                </h1>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5E7467] mt-1">
                  Ahara &amp; Body Guide
                </p>
              </div>
            </div>

            <nav className="space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentTab(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-full text-xs font-semibold transition-all active:scale-[0.98] ${
                      active
                        ? 'bg-[#17332A] text-[#F6F1E9] shadow-sm'
                        : 'text-[#5E7467] hover:bg-[#F6F1E9] hover:text-[#17332A]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon size={17} strokeWidth={active ? 2.2 : 1.8} />
                      <span>{item.label}</span>
                    </span>
                    {Boolean(item.badge && item.badge > 0) && (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-[#C85A28] text-white tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom Live Ritu Chip + Quick Scan + Get App CTA */}
          <div className="space-y-3 pt-4 border-t border-[#E6DFD3]">
            {rituInfo && (
              <div className="bg-[#F6F1E9] p-3 rounded-2xl border border-[#E6DFD3] space-y-1">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#5E7467]">
                  <span className="flex items-center gap-1">
                    <Calendar size={11} className="text-[#C85A28]" />
                    Current Ritu
                  </span>
                  {rituInfo.temp_celsius !== null && rituInfo.temp_celsius !== undefined && (
                    <span className="text-[#17332A] tabular-nums">{rituInfo.temp_celsius}°C</span>
                  )}
                </div>
                <p className="text-xs font-bold text-[#17332A]">
                  {rituInfo.sanskrit_name} ({rituInfo.city || 'Jaipur'})
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={jumpToScanner}
              className="w-full py-3 px-4 bg-[#C85A28] hover:bg-[#b24d20] text-white font-bold text-xs rounded-full shadow-md flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <Camera size={15} />
              <span>Scan Meal Now</span>
            </button>

            {!isCapacitorNative() && (
              <button
                type="button"
                onClick={() => setShowInstallModal(true)}
                className="w-full py-2.5 px-4 bg-[#F6F1E9] hover:bg-[#EDE4D5] text-[#17332A] border border-[#E6DFD3] font-semibold text-xs rounded-full flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <Smartphone size={14} className="text-[#C85A28]" />
                <span>Get App</span>
              </button>
            )}

            <div className="flex items-center justify-between px-1 text-[10px] font-medium text-[#5E7467]">
              <span className="flex items-center gap-1.5 tabular-nums">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                {foodCount !== null ? `${foodCount} Indian Foods` : 'Syncing...'}
              </span>
              {visionConfigured && (
                <span className="inline-flex items-center gap-0.5 text-[#C85A28] font-bold">
                  <Sparkles size={10} /> Live AI
                </span>
              )}
            </div>
          </div>
        </aside>

        {/* Right Main Content Canvas */}
        <main className="flex-1 min-w-0 w-full pt-3 lg:pt-0">
          {currentTab === 'home' && (
            <HomePage
              onNavigate={setCurrentTab}
              foodCount={foodCount}
              allFoods={allFoods}
              user={user}
              avatarState={avatarState}
              visionConfigured={visionConfigured}
              onAvatarUpdated={(newAvatar) => setAvatarState(newAvatar)}
              scannerSectionRef={scannerRef}
            />
          )}
          {currentTab === 'foods' && (
            <FoodsPage thali={thali} setThali={setThali} />
          )}
          {currentTab === 'history' && <HistoryPage />}
          {currentTab === 'profile' && (
            <ProfilePage
              onAuthChange={(u, av) => {
                setUser(u);
                setAvatarState(av);
              }}
            />
          )}
        </main>
      </div>

      {/* Mobile Floating Frosted-Glass Bottom Dock */}
      <BottomNav
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        onQuickScan={jumpToScanner}
        thaliItemCount={totalThaliCount}
      />
    </div>
  );
};

export const App: React.FC = () => (
  <ToastProvider>
    <AppShell />
  </ToastProvider>
);

export default App;
