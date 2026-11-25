import React, { useState } from 'react';
import {
  X,
  Flame,
  AlertTriangle,
  Sparkles,
  Plus,
  Minus,
  ShieldAlert,
  ArrowRight,
  Info,
  CheckCircle2
} from 'lucide-react';
import type {
  ScanFoodResponse,
  PlateAnalysisResult,
  CookingStyle,
  MealTime,
  AvatarStateRecord,
  FoodItem
} from '../types';
import { analyzePlateRules, createMeal, resolveImageUrl } from '../lib/api';

interface ScanResultModalProps {
  scanResult: ScanFoodResponse;
  allFoods: FoodItem[];
  onClose: () => void;
  onMealLogged: (newAvatarState: AvatarStateRecord) => void;
}

export const ScanResultModal: React.FC<ScanResultModalProps> = ({
  scanResult,
  allFoods,
  onClose,
  onMealLogged
}) => {
  const [analysis, setAnalysis] = useState<PlateAnalysisResult>(scanResult.analysis);
  const [items, setItems] = useState<
    Array<{
      food_id: number;
      name: string;
      unit: string;
      quantity: number;
      calories: number;
      protein_g: number;
      carbs_g: number;
      fat_g: number;
      fiber_g: number;
      virya: string;
    }>
  >(
    scanResult.analysis.items_breakdown.map((it) => ({
      food_id: it.food_id,
      name: it.name,
      unit: it.unit,
      quantity: it.quantity,
      calories: it.calories / Math.max(0.1, it.quantity),
      protein_g: it.protein_g / Math.max(0.1, it.quantity),
      carbs_g: it.carbs_g / Math.max(0.1, it.quantity),
      fat_g: it.fat_g / Math.max(0.1, it.quantity),
      fiber_g: it.fiber_g / Math.max(0.1, it.quantity),
      virya: it.virya
    }))
  );

  const [cookingStyle, setCookingStyle] = useState<CookingStyle>(
    scanResult.analysis.cooking_style || 'home'
  );
  const [mealTime, setMealTime] = useState<MealTime>(
    scanResult.analysis.meal_time || 'afternoon'
  );
  const [mealType, setMealType] = useState<string>(
    scanResult.analysis.meal_time === 'dinner'
      ? 'dinner'
      : scanResult.analysis.meal_time === 'morning'
      ? 'breakfast'
      : 'lunch'
  );

  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [isLogging, setIsLogging] = useState<boolean>(false);
  const [showAddDish, setShowAddDish] = useState<boolean>(false);
  const [dishSearch, setDishSearch] = useState<string>('');

  const thumbnailSrc = resolveImageUrl(scanResult.image_url);

  const buildPayloadItems = (list: typeof items) =>
    list.map((it) => ({
      food_id: it.food_id,
      quantity: it.quantity,
      detected_name: it.name,
      unit_label: it.unit,
      calories_kcal: it.calories,
      protein_g: it.protein_g,
      carbs_g: it.carbs_g,
      fat_g: it.fat_g,
      fiber_g: it.fiber_g,
      virya: it.virya as any
    }));

  const recompute = async (
    newItems: typeof items,
    newCookingStyle: CookingStyle,
    newMealTime: MealTime
  ) => {
    setIsUpdating(true);
    try {
      const res = await analyzePlateRules({
        items: buildPayloadItems(newItems),
        cooking_style: newCookingStyle,
        meal_time: newMealTime
      });
      setAnalysis(res);
    } catch (err) {
      console.warn('Re-score failed:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  const updateQuantity = (foodId: number, delta: number) => {
    const updated = items
      .map((it) => {
        if (it.food_id === foodId) {
          const newQty = Math.round((it.quantity + delta) * 10) / 10;
          return newQty > 0 ? { ...it, quantity: newQty } : null;
        }
        return it;
      })
      .filter(Boolean) as typeof items;

    setItems(updated);
    recompute(updated, cookingStyle, mealTime);
  };

  const addDish = (food: FoodItem) => {
    const existing = items.find((it) => it.food_id === food.id);
    let updated: typeof items;
    if (existing) {
      updated = items.map((it) =>
        it.food_id === food.id ? { ...it, quantity: it.quantity + 1 } : it
      );
    } else {
      updated = [
        ...items,
        {
          food_id: food.id,
          name: food.name,
          unit: food.default_unit,
          quantity: 1,
          calories: food.calories_kcal,
          protein_g: food.protein_g,
          carbs_g: food.carbs_g,
          fat_g: food.fat_g,
          fiber_g: food.fiber_g,
          virya: food.virya
        }
      ];
    }
    setItems(updated);
    setShowAddDish(false);
    setDishSearch('');
    recompute(updated, cookingStyle, mealTime);
  };

  const handleCookingStyleChange = (style: CookingStyle) => {
    setCookingStyle(style);
    recompute(items, style, mealTime);
  };

  const handleMealTimeChange = (time: MealTime) => {
    setMealTime(time);
    const mType = time === 'dinner' ? 'dinner' : time === 'morning' ? 'breakfast' : 'lunch';
    setMealType(mType);
    recompute(items, cookingStyle, time);
  };

  const handleLogMeal = async () => {
    setIsLogging(true);
    try {
      const res = await createMeal({
        items: buildPayloadItems(items),
        cooking_style: cookingStyle,
        meal_type: mealType,
        meal_time: mealTime,
        scan_mode: scanResult.scan_mode,
        image_key: scanResult.image_key
      });

      onMealLogged(res.avatar_state);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to log meal';
      alert(`Log meal failed: ${msg}`);
    } finally {
      setIsLogging(false);
    }
  };

  const filteredFoods = dishSearch.trim()
    ? allFoods
        .filter(
          (f) =>
            f.name.toLowerCase().includes(dishSearch.toLowerCase()) ||
            f.hindi_name.includes(dishSearch)
        )
        .slice(0, 8)
    : [];

  // Map net_virya_score (-6 .. +6) to 0..100% along Sheeta <-> Ushna gradient
  const viryaBarPercent = Math.max(
    6,
    Math.min(94, 50 + (analysis.net_virya_score / 6) * 44)
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#17332A]/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-[#F6F1E9] rounded-t-[28px] sm:rounded-[28px] max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#E6DFD3] animate-fade-slide-up">
        {/* Header */}
        <div className="px-5 py-4 bg-[#17332A] text-[#F6F1E9] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Sparkles size={18} className="text-[#C85A28]" />
            <div>
              <h3 className="font-serif-editorial font-semibold text-base leading-tight">
                {scanResult.scan_mode === 'label'
                  ? 'Packaged Label Audit'
                  : 'Ayurvedic Meal Breakdown'}
              </h3>
              <p className="text-[11px] text-[#F6F1E9]/70">
                {scanResult.vision_mode === 'gemini_live'
                  ? `Live Gemini Vision (${scanResult.vision_model || 'Flash'}) + D1 Dravyaguna`
                  : scanResult.vision_mode === 'voice_parsed'
                  ? 'Hinglish Voice Parser + D1 Dravyaguna'
                  : 'Smart Ayurvedic Fallback Engine'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Thumbnail & Vision Status / Fallback Banner */}
          {(thumbnailSrc || scanResult.vision_mode === 'demo_fallback') && (
            <div className="flex flex-col sm:flex-row gap-3 items-stretch">
              {thumbnailSrc && (
                <div className="w-full sm:w-28 h-28 rounded-2xl overflow-hidden border border-[#E6DFD3] bg-white shrink-0 shadow-xs">
                  <img
                    src={thumbnailSrc}
                    alt="Scanned meal"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {scanResult.vision_mode === 'demo_fallback' && (
                <div className="flex-1 p-3 rounded-2xl bg-[#FDF6E7] text-[#7D5611] border border-[#B88326]/30 text-xs flex items-start gap-2.5">
                  <Info size={16} className="shrink-0 text-[#B88326] mt-0.5" />
                  <div>
                    <strong className="font-bold block">
                      {scanResult.vision_error_reason
                        ? 'Live Vision Fallback'
                        : 'Smart Demo Fallback Active'}
                    </strong>
                    <span className="text-[11px] leading-relaxed">
                      {scanResult.vision_error_reason
                        ? `Live Vision Fallback: ${scanResult.vision_error_reason}`
                        : 'No GEMINI_API_KEY configured. Tune any dish below or add your key to unlock live photo recognition.'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* LABEL AUDIT MODE */}
          {scanResult.scan_mode === 'label' && scanResult.label_audit && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-[24px] border border-[#E6DFD3] shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#C85A28]">
                      Ingredient Audit
                    </span>
                    <h4 className="font-serif-editorial text-xl font-semibold text-[#17332A]">
                      {scanResult.label_audit.product_name}
                    </h4>
                  </div>
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full capitalize ${
                      scanResult.label_audit.guna_classification === 'sattvic'
                        ? 'bg-[#EDF4F0] text-[#17332A]'
                        : scanResult.label_audit.guna_classification === 'rajasic'
                        ? 'bg-[#FDF6E7] text-[#9E6E1B]'
                        : 'bg-[#FCF0EB] text-[#C85A28]'
                    }`}
                  >
                    {scanResult.label_audit.guna_classification} Guna
                  </span>
                </div>

                <div className="text-xs text-[#5E7467]">
                  Calories per serving:{' '}
                  <strong className="text-[#C85A28] text-sm">
                    ~{scanResult.label_audit.calories_per_serving} kcal
                  </strong>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-[#C85A28] flex items-center gap-1.5">
                    <ShieldAlert size={14} /> Additive &amp; Processing Red Flags
                  </span>
                  <ul className="space-y-1.5">
                    {scanResult.label_audit.red_flags.map((flag, idx) => (
                      <li
                        key={idx}
                        className="bg-[#FCF0EB] text-[#8F3D19] p-2.5 rounded-xl border border-[#C85A28]/20 text-xs flex items-start gap-2"
                      >
                        <span className="font-bold">•</span>
                        <span>{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#F6F1E9] p-3.5 rounded-2xl border border-[#E6DFD3] space-y-1 text-xs">
                  <strong className="text-[#17332A] block">Ayurvedic Verdict</strong>
                  <p className="text-[#17332A]/80 leading-relaxed">
                    {scanResult.label_audit.ayurvedic_verdict}
                  </p>
                </div>

                <div className="bg-[#EDF4F0] p-3.5 rounded-2xl border border-[#5E7467]/25 space-y-1 text-xs">
                  <strong className="text-[#17332A] flex items-center gap-1.5">
                    <Sparkles size={14} className="text-[#17332A]" /> Healthier Sattvic Swap
                  </strong>
                  <p className="text-[#17332A]/90 font-medium leading-relaxed">
                    {scanResult.label_audit.healthier_swap}
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full py-3.5 bg-[#17332A] text-[#F6F1E9] font-bold text-xs rounded-full shadow-md"
              >
                Close Audit
              </button>
            </div>
          )}

          {/* PLATE / VOICE MODE */}
          {scanResult.scan_mode !== 'label' && (
            <div className="space-y-4">
              {/* Calories & Macro Bento Card */}
              <div className="bg-white p-4 rounded-[24px] border border-[#E6DFD3] shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5E7467]">
                      Energy &amp; Macros
                    </span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-serif-editorial text-3xl font-semibold text-[#17332A]">
                        {analysis.total_calories}
                      </span>
                      <span className="text-xs font-semibold text-[#C85A28]">kcal</span>
                    </div>
                  </div>
                  {isUpdating && (
                    <span className="text-[11px] text-[#C85A28] font-semibold animate-pulse">
                      Re-scoring...
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#E6DFD3]/70 text-center">
                  <div className="bg-[#F6F1E9] p-2 rounded-xl">
                    <span className="block text-[10px] text-[#5E7467] font-medium">Protein</span>
                    <strong className="text-xs text-[#17332A]">{analysis.total_protein_g}g</strong>
                  </div>
                  <div className="bg-[#F6F1E9] p-2 rounded-xl">
                    <span className="block text-[10px] text-[#5E7467] font-medium">Carbs</span>
                    <strong className="text-xs text-[#17332A]">{analysis.total_carbs_g}g</strong>
                  </div>
                  <div className="bg-[#F6F1E9] p-2 rounded-xl">
                    <span className="block text-[10px] text-[#5E7467] font-medium">Fat</span>
                    <strong className="text-xs text-[#17332A]">{analysis.total_fat_g}g</strong>
                  </div>
                  <div className="bg-[#F6F1E9] p-2 rounded-xl">
                    <span className="block text-[10px] text-[#5E7467] font-medium">Fiber</span>
                    <strong className="text-xs text-[#17332A]">{analysis.total_fiber_g}g</strong>
                  </div>
                </div>
              </div>

              {/* Virya Thermal Spectrum + Doshas Bento Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Sleek Sheeta <-> Ushna Spectrum Bar */}
                <div className="bg-white p-4 rounded-[24px] border border-[#E6DFD3] shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#17332A]">
                      <Flame size={15} className="text-[#C85A28]" />
                      <span>Thermal Virya</span>
                    </div>
                    <span className="text-xs font-bold text-[#17332A]">
                      {analysis.net_virya_score > 0
                        ? `+${analysis.net_virya_score}`
                        : analysis.net_virya_score}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-[#17332A]">
                    {analysis.virya_classification}
                  </p>

                  <div className="space-y-1">
                    <div className="relative h-2.5 rounded-full bg-gradient-to-r from-[#1F6E7A] via-[#E6DFD3] to-[#C85A28]">
                      <span
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-[#17332A] shadow-sm transition-all duration-300"
                        style={{ left: `${viryaBarPercent}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-medium text-[#5E7467]">
                      <span>Sheeta (Cool)</span>
                      <span>Neutral</span>
                      <span>Ushna (Hot)</span>
                    </div>
                  </div>
                </div>

                {/* Dosha Impact Pills */}
                <div className="bg-white p-4 rounded-[24px] border border-[#E6DFD3] shadow-xs space-y-2">
                  <span className="text-xs font-bold text-[#17332A] block">Dosha Impact</span>
                  <div className="space-y-1.5 text-xs">
                    {(['vata', 'pitta', 'kapha'] as const).map((d) => {
                      const info = analysis.dosha_impact[d];
                      return (
                        <div
                          key={d}
                          className="flex items-center justify-between bg-[#F6F1E9] px-2.5 py-1.5 rounded-xl"
                        >
                          <span className="font-semibold capitalize text-[#17332A]">{d}</span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              info.direction === 'pacifying'
                                ? 'bg-[#EDF4F0] text-[#17332A]'
                                : info.direction === 'aggravating'
                                ? 'bg-[#FCF0EB] text-[#C85A28]'
                                : 'bg-white text-[#5E7467]'
                            }`}
                          >
                            {info.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Viruddha Ahara Alert Banner */}
              {analysis.viruddha_alerts.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#C85A28]">
                    <AlertTriangle size={15} />
                    <span>Viruddha Ahara Warning ({analysis.viruddha_alerts.length})</span>
                  </div>
                  {analysis.viruddha_alerts.map((alert) => (
                    <div
                      key={alert.rule_code}
                      className="bg-[#FCF0EB] border border-[#C85A28]/35 rounded-2xl p-3.5 text-xs space-y-1.5"
                    >
                      <strong className="text-[#9E4218] block font-bold">{alert.title}</strong>
                      <p className="text-[11px] text-[#17332A]/85 leading-relaxed">
                        {alert.explanation}
                      </p>
                      <div className="bg-white/90 p-2 rounded-xl text-[11px] text-[#17332A] font-medium border border-[#C85A28]/20">
                        ✦ <strong>Remedy:</strong> {alert.remedy}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-[#EDF4F0] border border-[#5E7467]/30 rounded-2xl p-3 text-xs flex items-center gap-2 text-[#17332A]">
                  <CheckCircle2 size={16} className="text-[#17332A] shrink-0" />
                  <span>Zero Viruddha Ahara food incompatibilities detected.</span>
                </div>
              )}

              {/* 1-Tap Portion & Ghee Tuner */}
              <div className="bg-white p-4 rounded-[24px] border border-[#E6DFD3] shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#17332A]">
                    1-Tap Portion &amp; Ghee Tuner
                  </h4>
                  <button
                    onClick={() => setShowAddDish(!showAddDish)}
                    className="text-xs font-semibold text-[#C85A28] hover:underline flex items-center gap-1"
                  >
                    <Plus size={14} />
                    <span>Add Missing Dish</span>
                  </button>
                </div>

                {showAddDish && (
                  <div className="p-2.5 bg-[#F6F1E9] rounded-2xl border border-[#E6DFD3] space-y-2 text-xs">
                    <input
                      type="text"
                      placeholder="Search dish (e.g. Aloo Paratha, Dal, Chaas)..."
                      value={dishSearch}
                      onChange={(e) => setDishSearch(e.target.value)}
                      className="w-full p-2 bg-white rounded-xl border border-[#E6DFD3] text-xs text-[#17332A] focus:outline-none focus:border-[#17332A]"
                    />
                    {filteredFoods.length > 0 && (
                      <div className="max-h-32 overflow-y-auto space-y-1">
                        {filteredFoods.map((f) => (
                          <div
                            key={f.id}
                            onClick={() => addDish(f)}
                            className="p-2 bg-white hover:bg-[#EDF4F0] rounded-xl cursor-pointer flex items-center justify-between text-xs"
                          >
                            <span className="font-semibold text-[#17332A]">
                              {f.name}{' '}
                              <span className="text-[#5E7467] font-normal">({f.hindi_name})</span>
                            </span>
                            <span className="text-[11px] font-bold text-[#C85A28]">
                              +{f.calories_kcal} kcal
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  {items.map((it) => (
                    <div
                      key={it.food_id}
                      className="bg-[#F6F1E9] px-3 py-2 rounded-2xl flex items-center justify-between text-xs border border-[#E6DFD3]/70"
                    >
                      <div className="truncate mr-2">
                        <span className="font-bold text-[#17332A]">{it.name}</span>
                        <span className="text-[11px] text-[#5E7467] ml-1.5">({it.unit})</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 bg-white p-1 rounded-full border border-[#E6DFD3]">
                        <button
                          onClick={() => updateQuantity(it.food_id, -0.5)}
                          className="w-6 h-6 bg-[#F6F1E9] hover:bg-[#E6DFD3] text-[#17332A] rounded-full flex items-center justify-center font-bold transition-colors"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-7 text-center font-bold text-xs text-[#17332A]">
                          {it.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(it.food_id, 0.5)}
                          className="w-6 h-6 bg-[#17332A] hover:bg-[#234a3e] text-white rounded-full flex items-center justify-center font-bold transition-colors"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#E6DFD3]">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5E7467] mb-1">
                      Cooking Style
                    </label>
                    <div className="grid grid-cols-2 gap-1 bg-[#F6F1E9] p-1 rounded-full border border-[#E6DFD3] text-[11px]">
                      <button
                        onClick={() => handleCookingStyleChange('home')}
                        className={`py-1.5 rounded-full font-semibold transition-all ${
                          cookingStyle === 'home'
                            ? 'bg-[#17332A] text-white shadow-xs'
                            : 'text-[#5E7467]'
                        }`}
                      >
                        Home Cooked
                      </button>
                      <button
                        onClick={() => handleCookingStyleChange('restaurant_ghee')}
                        className={`py-1.5 rounded-full font-semibold transition-all ${
                          cookingStyle === 'restaurant_ghee'
                            ? 'bg-[#C85A28] text-white shadow-xs'
                            : 'text-[#5E7467]'
                        }`}
                      >
                        Extra Ghee
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5E7467] mb-1">
                      Meal Time
                    </label>
                    <select
                      value={mealTime}
                      onChange={(e) => handleMealTimeChange(e.target.value as MealTime)}
                      className="w-full text-xs font-semibold bg-[#F6F1E9] px-3 py-2 rounded-full border border-[#E6DFD3] text-[#17332A] focus:outline-none"
                    >
                      <option value="morning">Morning (Breakfast)</option>
                      <option value="afternoon">Afternoon (Lunch)</option>
                      <option value="evening">Evening (Snack)</option>
                      <option value="dinner">Dinner (Night)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Anupana Remedy Card */}
              {analysis.anupana_remedies.length > 0 && (
                <div className="bg-white p-4 rounded-[24px] border border-[#E6DFD3] shadow-xs space-y-2">
                  <span className="text-xs font-bold text-[#17332A] flex items-center gap-1.5">
                    <Sparkles size={14} className="text-[#B88326]" />
                    <span>Balance This Meal (Anupana)</span>
                  </span>
                  <ul className="space-y-1.5 text-xs text-[#17332A]/85">
                    {analysis.anupana_remedies.map((tip, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 bg-[#F6F1E9] p-2.5 rounded-xl"
                      >
                        <span className="font-bold text-[#C85A28]">✦</span>
                        <span className="leading-snug">{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Log Meal CTA */}
              <button
                onClick={handleLogMeal}
                disabled={isLogging || items.length === 0}
                className="w-full py-3.5 bg-[#17332A] hover:bg-[#22493c] disabled:bg-gray-400 text-[#F6F1E9] font-bold text-sm rounded-full shadow-lg flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
              >
                {isLogging ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Logging &amp; Updating Avatar...</span>
                  </>
                ) : (
                  <>
                    <span>Log Meal &amp; Update My Avatar</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
