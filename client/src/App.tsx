import React, { useState, useEffect } from 'react';
import { TopHeader } from './components/TopHeader';
import { BottomNav, type NavTab } from './components/BottomNav';
import { InstallPrompt } from './components/InstallPrompt';
import { HomePage } from './pages/HomePage';
import { FoodsPage } from './pages/FoodsPage';
import { HistoryPage } from './pages/HistoryPage';
import { ProfilePage } from './pages/ProfilePage';
import { getHealth, getFoods, getAuthMe } from './lib/api';
import type { FoodItem, AvatarStateRecord, UserRecord } from './types';

interface ThaliItem {
  food: FoodItem;
  quantity: number;
}

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<NavTab>('home');
  const [foodCount, setFoodCount] = useState<number | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [allFoods, setAllFoods] = useState<FoodItem[]>([]);
  const [thali, setThali] = useState<ThaliItem[]>([]);
  const [avatarState, setAvatarState] = useState<AvatarStateRecord | null>(null);
  const [user, setUser] = useState<UserRecord | null>(null);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const [healthRes, foodsRes] = await Promise.all([
          getHealth().catch(() => null),
          getFoods().catch(() => [])
        ]);

        if (active) {
          if (healthRes) {
            setFoodCount(healthRes.food_count);
            setIsOnline(healthRes.ok);
          }
          if (foodsRes) {
            setAllFoods(foodsRes);
          }
        }
      } catch (err) {
        console.warn('Init error:', err);
      }
    }

    initialize();
  }, []);

  const totalThaliCount = thali.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col font-sans">
      <TopHeader foodCount={foodCount} isOnline={isOnline} />
      <InstallPrompt />

      <main className="flex-1 max-w-md mx-auto w-full px-3.5">
        {currentTab === 'home' && (
          <HomePage
            onNavigate={setCurrentTab}
            foodCount={foodCount}
            allFoods={allFoods}
            avatarState={avatarState}
            onAvatarUpdated={(newAvatar) => setAvatarState(newAvatar)}
          />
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
