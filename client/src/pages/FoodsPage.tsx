import React, { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Sparkles,
  Flame,
  AlertTriangle,
  CheckCircle2,
  X,
  ChevronUp,
  Info
} from 'lucide-react';
import type { FoodItem, CookingStyle, MealTime, PlateAnalysisResult } from '../types';
import { getFoods, analyzePlateRules } from '../lib/api';
import { ViryaPill } from '../components/ViryaPill';
import { DoshaBadge } from '../components/DoshaBadge';
import { FoodsGridSkeleton } from '../components/Skeletons';
import { useToast } from '../components/Toast';

interface ThaliItem {
  food: FoodItem;
  quantity: number;
}

interface FoodsPageProps {
  thali: ThaliItem[];
  setThali: React.Dispatch<React.SetStateAction<ThaliItem[]>>;
}

const CATEGORIES = [
  { id: '', label: 'All Dishes' },
  { id: 'roti_bread', label: 'Roti & Bread' },
  { id: 'dal_legume', label: 'Dal & Legumes' },
  { id: 'sabzi', label: 'Sabzi & Curries' },
  { id: 'rice_biryani', label: 'Rice & Meals' },
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'snack_chaat', label: 'Snacks & Chaat' },
  { id: 'dairy_drink', label: 'Dairy & Drinks' },
  { id: 'fruit', label: 'Fruits' },
  { id: 'sweet', label: 'Sweets' },
  { id: 'protein', label: 'Protein' }
];

export const FoodsPage: React.FC<FoodsPageProps> = ({ thali, setThali }) => {
  const toast = useToast();
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedVirya, setSelectedVirya] = useState<string>('');

  const [cookingStyle, setCookingStyle] = useState<CookingStyle>('home');
  const [mealTime, setMealTime] = useState<MealTime>('afternoon');

  const [isThaliOpen, setIsThaliOpen] = useState<boolean>(false);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<PlateAnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await getFoods({
          q: searchQuery,
          category: selectedCategory,
          virya: selectedVirya
        });
        if (active) setFoods(data);
      } catch (err) {
        console.error('Failed to fetch foods:', err);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, selectedCategory, selectedVirya]);

  const addToThali = (food: FoodItem) => {
    setThali((prev) => {
      const existing = prev.find((item) => item.food.id === food.id);
      if (existing) {
        return prev.map((item) =>
          item.food.id === food.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { food, quantity: 1 }];
    });
    setAnalysisResult(null);
  };

  const updateQuantity = (foodId: number, delta: number) => {
    setThali((prev) =>
      prev
        .map((item) => {
          if (item.food.id === foodId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as ThaliItem[]
    );
    setAnalysisResult(null);
  };

  const removeFromThali = (foodId: number) => {
    setThali((prev) => prev.filter((item) => item.food.id !== foodId));
    setAnalysisResult(null);
  };

  const clearThali = () => {
    setThali([]);
    setAnalysisResult(null);
    setIsThaliOpen(false);
  };

  const handleAnalyze = async () => {
    if (thali.length === 0) return;
    setAnalyzing(true);
    setAnalysisError(null);
    setIsThaliOpen(true);
    try {
      const res = await analyzePlateRules({
        items: thali.map((t) => ({ food_id: t.food.id, quantity: t.quantity })),
        cooking_style: cookingStyle,
        meal_time: mealTime
      });
      setAnalysisResult(res);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Analysis failed';
      setAnalysisError(message);
    } finally {
      setAnalyzing(false);
    }
  };

  const loadCurdAtNightTest = () => {
    const bhatura = foods.find((f) => f.slug === 'bhatura');
    const chole = foods.find((f) => f.slug === 'chole-masala');
    const curd = foods.find((f) => f.slug === 'plain-curd');

    const newThali: ThaliItem[] = [];
    if (bhatura) newThali.push({ food: bhatura, quantity: 2 });
    if (chole) newThali.push({ food: chole, quantity: 1 });
    if (curd) newThali.push({ food: curd, quantity: 1 });

    if (newThali.length > 0) {
      setThali(newThali);
      setMealTime('dinner');
      setCookingStyle('restaurant_ghee');
      setIsThaliOpen(true);
      toast.info('Loaded dinner Viruddha clash plate — click Analyze to test!');
    }
  };

  const rawCaloriesInThali = thali.reduce(
    (sum, t) => sum + t.food.calories_kcal * t.quantity,
    0
  );

  return (
    <div className="pb-36 lg:pb-10 space-y-5 animate-fade-slide-up">
      {/* Editorial Search & Filter Header */}
      <div className="bg-white p-5 rounded-[28px] border border-[#E6DFD3] shadow-[0_8px_30px_rgb(31,45,38,0.04)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#5E7467]">
                ICMR-NIN Nutrition · Classical Dravyaguna
              </span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#F6F1E9] text-[#17332A] border border-[#E6DFD3] tabular-nums">
                {loading ? 'Filtering...' : `${foods.length} Dishes`}
              </span>
            </div>
            <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#17332A] mt-0.5">
              Indian Foods &amp; Thali Tester
            </h2>
          </div>

          <button
            type="button"
            onClick={loadCurdAtNightTest}
            className="self-start sm:self-auto text-xs font-semibold text-[#C85A28] bg-[#FCF0EB] px-3.5 py-2 rounded-full border border-[#C85A28]/25 hover:bg-[#f9e2d8] active:scale-[0.98]"
          >
            Load Dinner Clash Test
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Search Input */}
          <div className="md:col-span-6 relative">
            <Search className="absolute left-3.5 top-3 text-[#5E7467]" size={16} />
            <input
              type="text"
              placeholder="Search Kiwi, Roti, Dal, Paneer, Dahi, Paratha..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-8 py-2.5 text-xs bg-[#F6F1E9] rounded-full border border-[#E6DFD3] focus:outline-none focus:border-[#17332A] text-[#17332A]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-2.5 text-[#5E7467] hover:text-[#17332A]"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Virya Filter Pill Bar */}
          <div className="md:col-span-6 flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs">
            {[
              { id: '', label: 'All Virya' },
              { id: 'ushna', label: '🔥 Ushna' },
              { id: 'sheeta', label: '❄️ Sheeta' },
              { id: 'neutral', label: '⚖️ Balanced' }
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedVirya(v.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap active:scale-[0.98] ${
                  selectedVirya === v.id
                    ? 'bg-[#17332A] text-[#F6F1E9] shadow-xs'
                    : 'bg-[#F6F1E9] text-[#5E7467] hover:bg-[#ECE5D8] border border-[#E6DFD3]'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap active:scale-[0.98] ${
                selectedCategory === cat.id
                  ? 'bg-[#C85A28] text-white shadow-xs'
                  : 'bg-[#F6F1E9] text-[#17332A]/75 hover:bg-[#ECE5D8]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Layout: Responsive Grid + Desktop Sticky Thali Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Foods Grid */}
        <div className={thali.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'}>
          {loading ? (
            <FoodsGridSkeleton compactCols={thali.length > 0} />
          ) : foods.length === 0 ? (
            <div className="bg-white p-8 rounded-[28px] text-center text-xs text-[#5E7467] border border-[#E6DFD3]">
              No dishes matching &ldquo;{searchQuery}&rdquo;. Try another Hindi or English term.
            </div>
          ) : (
            <div
              className={`grid gap-3.5 ${
                thali.length > 0
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
              }`}
            >
              {foods.map((food) => {
                const inThali = thali.find((t) => t.food.id === food.id);
                const viryaAccent =
                  food.virya === 'ushna'
                    ? 'bg-[#C85A28]'
                    : food.virya === 'sheeta'
                    ? 'bg-[#1F6E7A]'
                    : 'bg-[#2F5D50]';

                return (
                  <div
                    key={food.id}
                    className={`relative overflow-hidden bg-white rounded-[24px] p-4 pl-5 border shadow-[0_8px_24px_rgb(31,45,38,0.03)] transition-all flex flex-col justify-between space-y-3 ${
                      inThali
                        ? 'border-[#17332A]/45 ring-1 ring-[#17332A]/10'
                        : 'border-[#E6DFD3] hover:border-[#17332A]/30'
                    }`}
                  >
                    {/* Subtle Virya Color Accent Bar */}
                    <span className={`absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full ${viryaAccent}`} />

                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-[#17332A] leading-snug">
                          {food.name}
                        </h3>
                        <span className="inline-block text-[11px] font-medium text-[#5E7467] mt-0.5">
                          {food.hindi_name} · {food.default_unit} ({food.serving_grams}g)
                        </span>
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                          <span className="text-xs font-extrabold text-[#C85A28] tabular-nums">
                            {food.calories_kcal} kcal
                          </span>
                          <span className="text-[10px] text-[#5E7467] bg-[#F6F1E9] px-2 py-0.5 rounded-full tabular-nums">
                            P {food.protein_g}g · C {food.carbs_g}g · F {food.fat_g}g
                          </span>
                        </div>
                      </div>

                      {inThali ? (
                        <div className="flex items-center gap-1 bg-[#F6F1E9] rounded-full p-1 border border-[#17332A]/25 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateQuantity(food.id, -1)}
                            className="w-6 h-6 rounded-full bg-white text-[#17332A] flex items-center justify-center font-bold shadow-xs active:scale-90"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="w-5 text-center text-xs font-bold text-[#17332A] tabular-nums">
                            {inThali.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(food.id, 1)}
                            className="w-6 h-6 rounded-full bg-[#17332A] text-white flex items-center justify-center font-bold shadow-xs active:scale-90"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToThali(food)}
                          className="px-3 py-1.5 bg-[#F6F1E9] hover:bg-[#EDF4F0] text-[#17332A] font-bold text-xs rounded-full border border-[#E6DFD3] flex items-center gap-1 active:scale-95 shrink-0"
                        >
                          <Plus size={13} />
                          <span>Add</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#E6DFD3]/70">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <ViryaPill virya={food.virya} intensity={food.virya_intensity} />
                        <div className="flex items-center gap-1">
                          <DoshaBadge dosha="Vata" effect={food.vata_effect} />
                          <DoshaBadge dosha="Pitta" effect={food.pitta_effect} />
                          <DoshaBadge dosha="Kapha" effect={food.kapha_effect} />
                        </div>
                      </div>

                      {food.anupana_tip && (
                        <p className="text-[10px] text-[#5E7467] bg-[#F6F1E9] px-2.5 py-1.5 rounded-xl italic flex items-start gap-1.5">
                          <Info size={12} className="text-[#17332A] shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{food.anupana_tip}</span>
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Sticky Side Drawer for Thali Builder */}
        {thali.length > 0 && (
          <aside className="hidden lg:block lg:col-span-4 sticky top-6 bg-white/95 backdrop-blur-md rounded-[28px] p-5 border border-[#E6DFD3] shadow-[0_12px_34px_rgb(31,45,38,0.07)] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5E7467]">
                  Active Test Plate
                </span>
                <h3 className="font-serif-editorial text-xl font-semibold text-[#17332A]">
                  Your Thali Builder
                </h3>
              </div>
              <button
                type="button"
                onClick={clearThali}
                className="text-xs font-semibold text-[#5E7467] hover:text-[#C85A28]"
              >
                Clear
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {thali.map((item) => (
                <div
                  key={item.food.id}
                  className="bg-[#F6F1E9] p-2.5 rounded-2xl flex items-center justify-between text-xs border border-[#E6DFD3]/70"
                >
                  <div className="truncate mr-2">
                    <span className="font-bold text-[#17332A] block truncate">{item.food.name}</span>
                    <span className="text-[10px] text-[#5E7467] tabular-nums">
                      {Math.round(item.food.calories_kcal * item.quantity)} kcal
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.food.id, -1)}
                      className="w-6 h-6 bg-white rounded-full flex items-center justify-center border border-[#E6DFD3] active:scale-90"
                    >
                      <Minus size={11} />
                    </button>
                    <span className="w-5 text-center font-bold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.food.id, 1)}
                      className="w-6 h-6 bg-[#17332A] text-white rounded-full flex items-center justify-center active:scale-90"
                    >
                      <Plus size={11} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[#E6DFD3] flex items-center justify-between text-xs">
              <span className="text-[#5E7467] font-medium">Estimated Raw Total</span>
              <strong className="font-serif-editorial text-xl text-[#C85A28] tabular-nums">
                {Math.round(rawCaloriesInThali)} kcal
              </strong>
            </div>

            <button
              type="button"
              onClick={handleAnalyze}
              className="w-full py-3 bg-[#17332A] hover:bg-[#234a3e] text-[#F6F1E9] font-bold text-xs rounded-full shadow-md flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <Sparkles size={14} className="text-[#C85A28]" />
              <span>Analyze Thali &amp; Rules</span>
            </button>
          </aside>
        )}
      </div>

      {/* Floating Frosted-Glass Mobile Thali Summary Bar */}
      {thali.length > 0 && (
        <div className="lg:hidden fixed bottom-22 left-0 right-0 z-30 px-4 pointer-events-none">
          <div className="max-w-md mx-auto pointer-events-auto">
            <div className="bg-[#17332A]/95 backdrop-blur-xl text-[#F6F1E9] rounded-full p-2 pl-3.5 shadow-[0_14px_38px_rgba(23,51,42,0.3)] flex items-center justify-between border border-white/15">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#F6F1E9] text-[#17332A] font-bold flex items-center justify-center text-xs tabular-nums">
                  {thali.reduce((sum, it) => sum + it.quantity, 0)}
                </div>
                <div>
                  <h4 className="text-xs font-bold leading-tight">Your Thali</h4>
                  <p className="text-[10px] text-[#F6F1E9]/75 tabular-nums">
                    ~{Math.round(rawCaloriesInThali)} kcal · {thali.length} items
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAnalyze}
                className="px-4 py-2 bg-[#C85A28] hover:bg-[#b24d20] text-white text-xs font-bold rounded-full shadow-md flex items-center gap-1 active:scale-95"
              >
                <span>Analyze Thali</span>
                <ChevronUp size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Thali Analyzer Modal */}
      {isThaliOpen && (
        <div
          className="fixed inset-0 z-[70] bg-[#11201B]/55 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setIsThaliOpen(false)}
        >
          <div
            className="bg-[#F6F1E9] rounded-t-[28px] sm:rounded-[28px] max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-[#E6DFD3] animate-modal-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-20 px-5 py-4 bg-gradient-to-r from-[#17332A] to-[#11261F] text-[#F6F1E9] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-[#C85A28]" />
                <h3 className="font-serif-editorial font-semibold text-base">
                  Ayurvedic Thali Analyzer
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={clearThali}
                  className="text-xs text-[#F6F1E9]/75 hover:text-white px-2.5 py-1 rounded-full border border-white/20"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setIsThaliOpen(false)}
                  aria-label="Close Thali Analyzer"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white active:scale-95"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-white p-3.5 rounded-2xl border border-[#E6DFD3]">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5E7467] mb-1.5">
                    Cooking Style
                  </label>
                  <div className="grid grid-cols-2 gap-1 bg-[#F6F1E9] p-1 rounded-full">
                    <button
                      type="button"
                      onClick={() => setCookingStyle('home')}
                      className={`py-1.5 text-[11px] font-semibold rounded-full transition-all ${
                        cookingStyle === 'home' ? 'bg-[#17332A] text-white' : 'text-[#5E7467]'
                      }`}
                    >
                      Home Cooked
                    </button>
                    <button
                      type="button"
                      onClick={() => setCookingStyle('restaurant_ghee')}
                      className={`py-1.5 text-[11px] font-semibold rounded-full transition-all ${
                        cookingStyle === 'restaurant_ghee'
                          ? 'bg-[#C85A28] text-white'
                          : 'text-[#5E7467]'
                      }`}
                    >
                      Restaurant Ghee
                    </button>
                  </div>
                </div>

                <div className="bg-white p-3.5 rounded-2xl border border-[#E6DFD3]">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5E7467] mb-1.5">
                    Meal Time
                  </label>
                  <select
                    value={mealTime}
                    onChange={(e) => setMealTime(e.target.value as MealTime)}
                    className="w-full text-xs font-semibold bg-[#F6F1E9] px-3 py-2 rounded-full border border-[#E6DFD3] text-[#17332A]"
                  >
                    <option value="morning">Breakfast (Morning)</option>
                    <option value="afternoon">Lunch (Noon Agni Peak)</option>
                    <option value="evening">Snack (Evening)</option>
                    <option value="dinner">Dinner (Night Agni Low)</option>
                  </select>
                </div>
              </div>

              {/* Dishes */}
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {thali.map((item) => (
                  <div
                    key={item.food.id}
                    className="bg-white px-3 py-2 rounded-2xl border border-[#E6DFD3] flex items-center justify-between text-xs"
                  >
                    <div className="truncate mr-2">
                      <span className="font-bold text-[#17332A]">{item.food.name}</span>
                      <span className="text-[11px] text-[#5E7467] ml-1.5">
                        ({item.food.default_unit})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1 bg-[#F6F1E9] rounded-full p-0.5 border border-[#E6DFD3]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.food.id, -1)}
                          className="w-5 h-5 bg-white text-[#17332A] rounded-full flex items-center justify-center active:scale-90"
                        >
                          <Minus size={11} />
                        </button>
                        <span className="w-5 text-center font-bold tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.food.id, 1)}
                          className="w-5 h-5 bg-[#17332A] text-white rounded-full flex items-center justify-center active:scale-90"
                        >
                          <Plus size={11} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromThali(item.food.id)}
                        className="text-[#C85A28] p-1 hover:bg-[#FCF0EB] rounded-full"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleAnalyze}
                disabled={analyzing || thali.length === 0}
                className="w-full py-3 bg-[#17332A] hover:bg-[#234a3e] disabled:bg-gray-400 text-[#F6F1E9] font-bold text-xs rounded-full shadow-md flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                {analyzing ? 'Computing Ayurvedic Metrics...' : 'Re-Run Ayurvedic Plate Analysis'}
              </button>

              {analysisError && (
                <div className="p-3 bg-red-50 text-red-700 text-xs rounded-2xl border border-red-200">
                  {analysisError}
                </div>
              )}

              {analysisResult && (
                <div className="space-y-3.5 pt-2 border-t border-[#E6DFD3]">
                  <div className="bg-white p-4 rounded-2xl border border-[#E6DFD3] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#17332A]">Total Plate Energy</span>
                      <span className="font-serif-editorial text-2xl font-semibold text-[#C85A28] tabular-nums">
                        {analysisResult.total_calories} kcal
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-center pt-2 border-t border-[#E6DFD3]/70">
                      <div className="bg-[#F6F1E9] p-2 rounded-xl">
                        <span className="block text-[10px] text-[#5E7467]">Protein</span>
                        <strong className="text-xs text-[#17332A] tabular-nums">{analysisResult.total_protein_g}g</strong>
                      </div>
                      <div className="bg-[#F6F1E9] p-2 rounded-xl">
                        <span className="block text-[10px] text-[#5E7467]">Carbs</span>
                        <strong className="text-xs text-[#17332A] tabular-nums">{analysisResult.total_carbs_g}g</strong>
                      </div>
                      <div className="bg-[#F6F1E9] p-2 rounded-xl">
                        <span className="block text-[10px] text-[#5E7467]">Fat</span>
                        <strong className="text-xs text-[#17332A] tabular-nums">{analysisResult.total_fat_g}g</strong>
                      </div>
                      <div className="bg-[#F6F1E9] p-2 rounded-xl">
                        <span className="block text-[10px] text-[#5E7467]">Fiber</span>
                        <strong className="text-xs text-[#17332A] tabular-nums">{analysisResult.total_fiber_g}g</strong>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-[#E6DFD3] flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs">
                      <Flame size={16} className="text-[#C85A28]" />
                      <span className="font-bold text-[#17332A]">{analysisResult.virya_classification}</span>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#F6F1E9] text-[#17332A] tabular-nums">
                      Virya {analysisResult.net_virya_score > 0 ? `+${analysisResult.net_virya_score}` : analysisResult.net_virya_score}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(['vata', 'pitta', 'kapha'] as const).map((d) => {
                      const info = analysisResult.dosha_impact[d];
                      return (
                        <div key={d} className="bg-white p-2.5 rounded-2xl border border-[#E6DFD3] text-center">
                          <span className="block text-[11px] font-bold capitalize text-[#17332A]">{d}</span>
                          <span
                            className={`inline-block text-[10px] font-bold mt-1 px-2 py-0.5 rounded-full ${
                              info.direction === 'pacifying'
                                ? 'bg-[#EDF4F0] text-[#17332A]'
                                : info.direction === 'aggravating'
                                ? 'bg-[#FCF0EB] text-[#C85A28]'
                                : 'bg-[#F6F1E9] text-[#5E7467]'
                            }`}
                          >
                            {info.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {analysisResult.viruddha_alerts.length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#C85A28]">
                        <AlertTriangle size={15} />
                        <span>Viruddha Ahara Clash ({analysisResult.viruddha_alerts.length})</span>
                      </div>
                      {analysisResult.viruddha_alerts.map((alert) => (
                        <div
                          key={alert.rule_code}
                          className="bg-[#FCF0EB] border border-[#C85A28]/35 rounded-2xl p-3.5 text-xs space-y-1.5"
                        >
                          <strong className="text-[#9E4218] block">{alert.title}</strong>
                          <p className="text-[11px] text-[#17332A]/85">{alert.explanation}</p>
                          <div className="bg-white/90 p-2 rounded-xl text-[11px] text-[#17332A]">
                            ✦ <strong>Remedy:</strong> {alert.remedy}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-[#EDF4F0] border border-[#5E7467]/30 rounded-2xl p-3 text-xs flex items-center gap-2 text-[#17332A]">
                      <CheckCircle2 size={16} className="shrink-0" />
                      <span>Zero Viruddha Ahara food incompatibilities detected!</span>
                    </div>
                  )}

                  {analysisResult.anupana_remedies.length > 0 && (
                    <div className="bg-[#FAF5EB] p-4 rounded-2xl border border-[#E6DFD3] space-y-2">
                      <h4 className="text-xs font-bold text-[#17332A] flex items-center gap-1.5">
                        <Sparkles size={14} className="text-[#B88326]" />
                        <span>Indian Kitchen Anupana</span>
                      </h4>
                      <ul className="space-y-1.5 text-[11px] text-[#17332A]/85">
                        {analysisResult.anupana_remedies.map((tip, idx) => (
                          <li key={idx} className="bg-white/85 p-2 rounded-xl flex items-start gap-1.5">
                            <span className="font-bold text-[#C85A28]">✦</span>
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
