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

interface ThaliItem {
  food: FoodItem;
  quantity: number;
}

interface FoodsPageProps {
  thali: ThaliItem[];
  setThali: React.Dispatch<React.SetStateAction<ThaliItem[]>>;
}

const CATEGORIES = [
  { id: '', label: 'All' },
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
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedVirya, setSelectedVirya] = useState<string>('');

  // Thali Settings
  const [cookingStyle, setCookingStyle] = useState<CookingStyle>('home');
  const [mealTime, setMealTime] = useState<MealTime>('afternoon');

  // Thali Modal / Analysis State
  const [isThaliOpen, setIsThaliOpen] = useState<boolean>(false);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<PlateAnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Fetch foods with debounce on search query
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
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, selectedCategory, selectedVirya]);

  // Thali operations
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
    // Reset previous analysis so user knows to re-analyze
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

  // Perform plate analysis
  const handleAnalyze = async () => {
    if (thali.length === 0) return;
    setAnalyzing(true);
    setAnalysisError(null);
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

  // Pre-load classic Viruddha test: Chole Bhature + Curd at Dinner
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
    }
  };

  // Compute estimated raw calories in Thali
  const rawCaloriesInThali = thali.reduce(
    (sum, t) => sum + t.food.calories_kcal * t.quantity,
    0
  );

  return (
    <div className="pb-28 pt-2 space-y-3.5">
      {/* Header and Search */}
      <div className="bg-white p-3.5 rounded-2xl border border-[#1B3830]/10 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#1B3830]">Curated Indian Foods</h2>
            <p className="text-[11px] text-[#1B3830]/70">ICMR-NIN nutrition + Ayurvedic Dravyaguna</p>
          </div>
          <button
            onClick={loadCurdAtNightTest}
            className="text-[11px] font-semibold text-[#D96B27] bg-[#FDF0ED] px-2.5 py-1 rounded-lg border border-[#D96B27]/20 hover:bg-[#FDF0ED]/80 transition-colors"
          >
            Load Dinner Test
          </button>
        </div>

        {/* Live Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-[#1B3830]/40" size={17} />
          <input
            type="text"
            placeholder="Search Roti, Dal, Paneer, Dahi, Paratha..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs bg-[#FAF6F0] rounded-xl border border-[#1B3830]/10 focus:outline-none focus:border-[#2F5D50] text-[#1B3830]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-2.5 text-xs text-[#1B3830]/40 hover:text-[#1B3830]"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Virya Filter Pill Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <span className="text-[11px] font-medium text-[#1B3830]/60 mr-1 shrink-0">Virya:</span>
          {[
            { id: '', label: 'All' },
            { id: 'ushna', label: '🔥 Ushna (Heating)' },
            { id: 'sheeta', label: '❄️ Sheeta (Cooling)' },
            { id: 'neutral', label: '⚖️ Neutral' }
          ].map((v) => (
            <button
              key={v.id}
              onClick={() => setSelectedVirya(v.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors ${
                selectedVirya === v.id
                  ? 'bg-[#2F5D50] text-[#FAF6F0] shadow-xs'
                  : 'bg-[#FAF6F0] text-[#1B3830]/70 hover:bg-[#E7EFEA]'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        {/* Category Horizontal Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#D96B27] text-white shadow-xs'
                  : 'bg-[#FAF6F0] text-[#1B3830]/80 hover:bg-[#F5EFE6]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Foods Grid / List */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="text-center py-12 text-xs text-[#1B3830]/60">
            <div className="w-6 h-6 border-2 border-[#2F5D50] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading authentic Ayurvedic foods...
          </div>
        ) : foods.length === 0 ? (
          <div className="bg-white p-6 rounded-2xl text-center text-xs text-[#1B3830]/70 border border-[#1B3830]/10">
            No dishes matching &ldquo;{searchQuery}&rdquo;. Try another Hindi or English term.
          </div>
        ) : (
          foods.map((food) => {
            const inThali = thali.find((t) => t.food.id === food.id);

            return (
              <div
                key={food.id}
                className="bg-white rounded-2xl p-3.5 border border-[#1B3830]/10 shadow-xs hover:border-[#2F5D50]/30 transition-all space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-[#1B3830]">{food.name}</h3>
                      <span className="text-xs font-medium text-[#2F5D50] bg-[#E7EFEA] px-1.5 py-0.2 rounded">
                        {food.hindi_name}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#1B3830]/60 mt-0.5">
                      {food.default_unit} ({food.serving_grams}g) • <strong className="text-[#1B3830]">{food.calories_kcal} kcal</strong>
                    </p>
                  </div>

                  {/* Add / Quantity Button */}
                  {inThali ? (
                    <div className="flex items-center gap-1.5 bg-[#FAF6F0] rounded-xl p-1 border border-[#2F5D50]/30">
                      <button
                        onClick={() => updateQuantity(food.id, -1)}
                        className="w-6 h-6 rounded-lg bg-white text-[#2F5D50] flex items-center justify-center font-bold text-xs shadow-xs hover:bg-[#FAF6F0]"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-5 text-center text-xs font-bold text-[#1B3830]">
                        {inThali.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(food.id, 1)}
                        className="w-6 h-6 rounded-lg bg-[#2F5D50] text-white flex items-center justify-center font-bold text-xs shadow-xs hover:bg-[#1B3830]"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addToThali(food)}
                      className="px-2.5 py-1.5 bg-[#FAF6F0] hover:bg-[#E7EFEA] text-[#2F5D50] font-bold text-xs rounded-xl border border-[#2F5D50]/20 flex items-center gap-1 transition-colors active:scale-95"
                    >
                      <Plus size={14} />
                      Add to Thali
                    </button>
                  )}
                </div>

                {/* Ayurvedic Attributes Bar */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-[#1B3830]/5">
                  <ViryaPill virya={food.virya} intensity={food.virya_intensity} />
                  <div className="flex items-center gap-1">
                    <DoshaBadge dosha="Vata" effect={food.vata_effect} />
                    <DoshaBadge dosha="Pitta" effect={food.pitta_effect} />
                    <DoshaBadge dosha="Kapha" effect={food.kapha_effect} />
                  </div>
                </div>

                {/* Kitchen Balancing Tip */}
                {food.anupana_tip && (
                  <p className="text-[10px] text-[#1B3830]/75 bg-[#FAF6F0] px-2 py-1 rounded-lg italic flex items-center gap-1">
                    <Info size={12} className="text-[#2F5D50] shrink-0" />
                    <span>{food.anupana_tip}</span>
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Floating Thali Tray Bar */}
      {thali.length > 0 && (
        <div className="fixed bottom-16 left-0 right-0 z-30 px-3 pointer-events-none">
          <div className="max-w-md mx-auto pointer-events-auto">
            <div className="bg-[#2F5D50] text-[#FAF6F0] rounded-2xl p-3 shadow-lg flex items-center justify-between border border-white/20 backdrop-blur-md">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#FAF6F0] text-[#2F5D50] font-bold flex items-center justify-center text-xs shadow-inner">
                  {thali.reduce((sum, it) => sum + it.quantity, 0)}
                </div>
                <div>
                  <h4 className="text-xs font-bold leading-tight">Your Thali Test Plate</h4>
                  <p className="text-[10px] text-[#FAF6F0]/80">
                    ~{Math.round(rawCaloriesInThali)} kcal • {thali.length} items
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsThaliOpen(true)}
                  className="px-3 py-1.5 bg-[#D96B27] hover:bg-[#C25A1D] text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-1 active:scale-95 transition-all"
                >
                  <span>Analyze Thali</span>
                  <ChevronUp size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Thali Analyzer Drawer / Modal */}
      {isThaliOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex flex-col justify-end">
          <div className="bg-[#FAF6F0] rounded-t-3xl max-w-md mx-auto w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-200">
            {/* Modal Header */}
            <div className="px-4 py-3.5 bg-[#2F5D50] text-[#FAF6F0] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-[#D96B27]" />
                <h3 className="font-bold text-sm">Ayurvedic Thali Analyzer</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={clearThali}
                  className="text-xs text-[#FAF6F0]/70 hover:text-white px-2 py-0.5 rounded border border-white/20"
                >
                  Clear
                </button>
                <button
                  onClick={() => setIsThaliOpen(false)}
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Modal Content Scroll Area */}
            <div className="p-4 overflow-y-auto space-y-4">
              {/* Cooking Style & Meal Time Selectors */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                {/* Cooking Style Toggle */}
                <div className="bg-white p-2.5 rounded-xl border border-[#1B3830]/10">
                  <label className="block text-[11px] font-bold text-[#1B3830] mb-1">
                    Cooking Style:
                  </label>
                  <div className="grid grid-cols-2 gap-1 bg-[#FAF6F0] p-0.5 rounded-lg">
                    <button
                      onClick={() => setCookingStyle('home')}
                      className={`py-1 text-[11px] font-semibold rounded-md transition-all ${
                        cookingStyle === 'home'
                          ? 'bg-[#2F5D50] text-white shadow-xs'
                          : 'text-[#1B3830]/70'
                      }`}
                    >
                      Home Cooked
                    </button>
                    <button
                      onClick={() => setCookingStyle('restaurant_ghee')}
                      className={`py-1 text-[11px] font-semibold rounded-md transition-all ${
                        cookingStyle === 'restaurant_ghee'
                          ? 'bg-[#D96B27] text-white shadow-xs'
                          : 'text-[#1B3830]/70'
                      }`}
                    >
                      Restaurant Ghee
                    </button>
                  </div>
                  {cookingStyle === 'restaurant_ghee' && (
                    <p className="text-[10px] text-[#D96B27] mt-1 font-medium">
                      +25% kcal, +6g fat, +0.5 Virya & +1 Pitta load
                    </p>
                  )}
                </div>

                {/* Meal Time Selector */}
                <div className="bg-white p-2.5 rounded-xl border border-[#1B3830]/10">
                  <label className="block text-[11px] font-bold text-[#1B3830] mb-1">
                    Meal Time:
                  </label>
                  <select
                    value={mealTime}
                    onChange={(e) => setMealTime(e.target.value as MealTime)}
                    className="w-full text-xs font-semibold bg-[#FAF6F0] p-1.5 rounded-lg border border-[#1B3830]/15 text-[#1B3830] focus:outline-none"
                  >
                    <option value="morning">Breakfast (Morning)</option>
                    <option value="afternoon">Lunch (Noon Agni Peak)</option>
                    <option value="evening">Snack (Evening)</option>
                    <option value="dinner">Dinner (Night Agni Low)</option>
                  </select>
                  {mealTime === 'dinner' && (
                    <p className="text-[10px] text-[#2F5D50] mt-1 font-medium">
                      Activates nighttime Viruddha rules (e.g. Curd)
                    </p>
                  )}
                </div>
              </div>

              {/* Items on the plate */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-[#1B3830]">Dishes on Your Plate ({thali.length})</h4>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {thali.map((item) => (
                    <div
                      key={item.food.id}
                      className="bg-white p-2 rounded-xl border border-[#1B3830]/10 flex items-center justify-between text-xs"
                    >
                      <div className="truncate mr-2">
                        <span className="font-bold text-[#1B3830]">{item.food.name}</span>
                        <span className="text-[11px] text-[#1B3830]/60 ml-1">
                          ({item.food.default_unit})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-1 bg-[#FAF6F0] rounded-lg p-0.5 border border-[#1B3830]/10">
                          <button
                            onClick={() => updateQuantity(item.food.id, -1)}
                            className="w-5 h-5 bg-white text-[#2F5D50] rounded flex items-center justify-center font-bold"
                          >
                            <Minus size={11} />
                          </button>
                          <span className="w-5 text-center font-bold text-xs">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.food.id, 1)}
                            className="w-5 h-5 bg-[#2F5D50] text-white rounded flex items-center justify-center font-bold"
                          >
                            <Plus size={11} />
                          </button>
                        </div>
                        <button
                          onClick={() => removeFromThali(item.food.id)}
                          className="text-[#D96B27] p-1 hover:bg-[#FDF0ED] rounded"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button: Analyze */}
              <button
                onClick={handleAnalyze}
                disabled={analyzing || thali.length === 0}
                className="w-full py-2.5 bg-[#2F5D50] hover:bg-[#1B3830] disabled:bg-[#1B3830]/30 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                {analyzing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Computing Ayurvedic Metrics...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={15} />
                    <span>Run Deterministic Ayurvedic Analysis</span>
                  </>
                )}
              </button>

              {analysisError && (
                <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200">
                  {analysisError}
                </div>
              )}

              {/* Analysis Results Display */}
              {analysisResult && (
                <div className="space-y-3.5 pt-2 border-t border-[#1B3830]/10 animate-in fade-in duration-150">
                  {/* Calorie & Macro Dashboard */}
                  <div className="bg-white p-3.5 rounded-2xl border border-[#1B3830]/10 shadow-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1B3830]">Nutritional Aggregation</span>
                      <span className="text-sm font-extrabold text-[#D96B27]">
                        {analysisResult.total_calories} kcal
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 text-center pt-1 border-t border-[#1B3830]/5">
                      <div className="bg-[#FAF6F0] p-1.5 rounded-lg">
                        <span className="block text-[10px] text-[#1B3830]/60 font-medium">Protein</span>
                        <strong className="text-xs text-[#2F5D50]">{analysisResult.total_protein_g}g</strong>
                      </div>
                      <div className="bg-[#FAF6F0] p-1.5 rounded-lg">
                        <span className="block text-[10px] text-[#1B3830]/60 font-medium">Carbs</span>
                        <strong className="text-xs text-[#2F5D50]">{analysisResult.total_carbs_g}g</strong>
                      </div>
                      <div className="bg-[#FAF6F0] p-1.5 rounded-lg">
                        <span className="block text-[10px] text-[#1B3830]/60 font-medium">Fat</span>
                        <strong className="text-xs text-[#2F5D50]">{analysisResult.total_fat_g}g</strong>
                      </div>
                      <div className="bg-[#FAF6F0] p-1.5 rounded-lg">
                        <span className="block text-[10px] text-[#1B3830]/60 font-medium">Fiber</span>
                        <strong className="text-xs text-[#2F5D50]">{analysisResult.total_fiber_g}g</strong>
                      </div>
                    </div>
                  </div>

                  {/* Thermal Virya Thermometer Card */}
                  <div className="bg-white p-3.5 rounded-2xl border border-[#1B3830]/10 shadow-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Flame size={16} className="text-[#D96B27]" />
                        <span className="text-xs font-bold text-[#1B3830]">Plate Thermal Nature (Virya)</span>
                      </div>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#FAF6F0] text-[#1B3830]">
                        Score: {analysisResult.net_virya_score > 0 ? `+${analysisResult.net_virya_score}` : analysisResult.net_virya_score}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-gradient-to-r from-[#2B7A8B]/10 via-[#FAF6F0] to-[#D96B27]/10 border border-[#1B3830]/5 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1B3830]">
                        {analysisResult.virya_classification}
                      </span>
                      <span className="text-[11px] text-[#1B3830]/70 font-medium">
                        {analysisResult.net_virya_score > 0
                          ? 'Warming/Ushna digestive stimulation'
                          : analysisResult.net_virya_score < 0
                          ? 'Cooling/Sheeta digestive pacification'
                          : 'Balanced temperature'}
                      </span>
                    </div>
                  </div>

                  {/* Dosha Impact Breakdown */}
                  <div className="bg-white p-3.5 rounded-2xl border border-[#1B3830]/10 shadow-xs space-y-2">
                    <h4 className="text-xs font-bold text-[#1B3830]">Dosha Impact</h4>
                    <div className="grid grid-cols-3 gap-2">
                      {/* Vata */}
                      <div className="bg-[#FAF6F0] p-2 rounded-xl text-center border border-[#1B3830]/5">
                        <span className="block text-[11px] font-bold text-[#1B3830]">Vata</span>
                        <span className={`inline-block text-[11px] font-semibold mt-1 px-1.5 py-0.5 rounded ${
                          analysisResult.dosha_impact.vata.delta > 0
                            ? 'bg-[#FDF0ED] text-[#D96B27]'
                            : analysisResult.dosha_impact.vata.delta < 0
                            ? 'bg-[#E7EFEA] text-[#2F5D50]'
                            : 'bg-white text-gray-600'
                        }`}>
                          {analysisResult.dosha_impact.vata.label}
                        </span>
                      </div>

                      {/* Pitta */}
                      <div className="bg-[#FAF6F0] p-2 rounded-xl text-center border border-[#1B3830]/5">
                        <span className="block text-[11px] font-bold text-[#1B3830]">Pitta</span>
                        <span className={`inline-block text-[11px] font-semibold mt-1 px-1.5 py-0.5 rounded ${
                          analysisResult.dosha_impact.pitta.delta > 0
                            ? 'bg-[#FDF0ED] text-[#D96B27]'
                            : analysisResult.dosha_impact.pitta.delta < 0
                            ? 'bg-[#E7EFEA] text-[#2F5D50]'
                            : 'bg-white text-gray-600'
                        }`}>
                          {analysisResult.dosha_impact.pitta.label}
                        </span>
                      </div>

                      {/* Kapha */}
                      <div className="bg-[#FAF6F0] p-2 rounded-xl text-center border border-[#1B3830]/5">
                        <span className="block text-[11px] font-bold text-[#1B3830]">Kapha</span>
                        <span className={`inline-block text-[11px] font-semibold mt-1 px-1.5 py-0.5 rounded ${
                          analysisResult.dosha_impact.kapha.delta > 0
                            ? 'bg-[#FDF0ED] text-[#D96B27]'
                            : analysisResult.dosha_impact.kapha.delta < 0
                            ? 'bg-[#E7EFEA] text-[#2F5D50]'
                            : 'bg-white text-gray-600'
                        }`}>
                          {analysisResult.dosha_impact.kapha.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Viruddha Ahara Warnings */}
                  {analysisResult.viruddha_alerts.length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#D96B27]">
                        <AlertTriangle size={15} />
                        <span>Viruddha Ahara Clash Detected ({analysisResult.viruddha_alerts.length})</span>
                      </div>

                      {analysisResult.viruddha_alerts.map((alert) => (
                        <div
                          key={alert.rule_code}
                          className="bg-[#FDF0ED] border border-[#D96B27]/40 rounded-xl p-3 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <strong className="text-[#D96B27] font-bold">{alert.title}</strong>
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#D96B27] text-white px-1.5 py-0.2 rounded">
                              {alert.severity}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#1B3830]/80 leading-relaxed">
                            {alert.explanation}
                          </p>
                          <div className="bg-white/80 p-2 rounded-lg text-[11px] text-[#2F5D50] font-medium border border-[#D96B27]/20">
                            <strong>Remedy: </strong> {alert.remedy}
                          </div>
                          <div className="text-[10px] text-[#1B3830]/60">
                            Triggered by: {alert.triggered_by.join(' + ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-[#E7EFEA] border border-[#80B89D]/40 rounded-xl p-3 text-xs flex items-center gap-2 text-[#2F5D50]">
                      <CheckCircle2 size={16} className="shrink-0" />
                      <span>No Viruddha Ahara (incompatible food clashes) detected on this plate!</span>
                    </div>
                  )}

                  {/* Anupana Balancing Remedies */}
                  {analysisResult.anupana_remedies.length > 0 && (
                    <div className="bg-white p-3.5 rounded-2xl border border-[#1B3830]/10 shadow-xs space-y-2">
                      <div className="flex items-center gap-1.5">
                        <Sparkles size={15} className="text-[#2F5D50]" />
                        <h4 className="text-xs font-bold text-[#1B3830]">
                          Indian Kitchen Anupana (Balance This Meal)
                        </h4>
                      </div>
                      <ul className="space-y-1.5">
                        {analysisResult.anupana_remedies.map((tip, idx) => (
                          <li
                            key={idx}
                            className="text-[11px] text-[#1B3830]/80 bg-[#FAF6F0] p-2 rounded-xl border border-[#1B3830]/5 flex items-start gap-1.5"
                          >
                            <span className="font-bold text-[#2F5D50] shrink-0">✦</span>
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
