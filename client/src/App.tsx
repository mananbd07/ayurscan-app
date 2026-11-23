import React, { useState, useEffect } from 'react';
import { TopHeader } from './components/TopHeader';
import { BottomNav, type NavTab } from './components/BottomNav';
import { HomePage } from './pages/HomePage';
import { FoodsPage } from './pages/FoodsPage';
import { HistoryPage } from './pages/HistoryPage';
import { ProfilePage } from './pages/ProfilePage';
import { getHealth } from './lib/api';
import type { FoodItem } from './types';

interface ThaliItem {
  food: FoodItem;
  quantity: number;
}

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<NavTab>('home');
  const [foodCount, setFoodCount] = useState<number | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [thali, setThali] = useState<ThaliItem[]>([]);

  useEffect(() => {
    let active = true;

    async function checkBackend() {
      try {
        const res = await getHealth();
        if (active) {
          setFoodCount(res.food_count);
          setIsOnline(res.ok);
        }
      } catch (err) {
        if (active) {
          console.warn('API health check error:', err);
          setIsOnline(false);
        }
      }
    }

    checkBackend();
    const interval = setInterval(checkBackend, 30000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const totalThaliCount = thali.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col font-sans">
      <TopHeader foodCount={foodCount} isOnline={isOnline} />

      <main className="flex-1 max-w-md mx-auto w-full px-3.5">
        {currentTab === 'home' && (
          <HomePage onNavigate={setCurrentTab} foodCount={foodCount} />
        )}
        {currentTab === 'foods' && (
          <FoodsPage thali={thali} setThali={setThali} />
        )}
        {currentTab === 'history' && <HistoryPage />}
        {currentTab === 'profile' && <ProfilePage />}
      </main>

      <BottomNav
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        thaliItemCount={totalThaliCount}
      />
    </div>
  );
};

export default App;
