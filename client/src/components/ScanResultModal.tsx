import React, { useState } from 'react';
import {
  X,
  Flame,
  AlertTriangle,
  Sparkles,
  Plus,
  Minus,
  CheckCircle2,
  Tag,
  ShieldAlert,
  ArrowRight,
  Info,
  ChevronDown
} from 'lucide-react';
import type {
  ScanFoodResponse,
  PlateAnalysisResult,
  CookingStyle,
  MealTime,
  AvatarStateRecord,
  FoodItem
} from '../types';
import { analyzePlateRules, createMeal } from '../lib/api';
import { ViryaPill } from './ViryaPill';
import { DoshaBadge } from './DoshaBadge';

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
    Array<{ food_id: number; name: string; unit: string; quantity: number; calories: number }>
  >(
    scanResult.analysis.items_breakdown.map((it) => ({
      food_id: it.food_id,
      name: it.name,
      unit: it.unit,
      quantity: it.quantity,
      calories: it.calories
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

  // Re-calculate analysis when portion/ghee/time changes
  const recompute = async (
    newItems: typeof items,
    newCookingStyle: CookingStyle,
    newMealTime: MealTime
  ) => {
    setIsUpdating(true);
    try {
      const res = await analyzePlateRules({
        items: newItems.map((it) => ({ food_id: it.food_id, quantity: it.quantity })),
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
          calories: food.calories_kcal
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
        items: items.map((it) => ({ food_id: it.food_id, quantity: it.quantity })),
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
    ? allFoods.filter((f) =>
        f.name.toLowerCase().includes(dishSearch.toLowerCase()) ||
        f.hindi_name.includes(dishSearch)
      ).slice(0, 8)
    : [];

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex flex-col justify-end">
      <div className="bg-[#FAF6F0] rounded-t-3xl max-w-md mx-auto w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-200">
        {/* Header */}
        <div className="px-4 py-3 bg-[#2F5D50] text-[#FAF6F0] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-[#D96B27]" />
            <h3 className="font-bold text-sm">
              {scanResult.scan_mode === 'label'
                ? 'Packaged Food Label Verdict'
                : 'Scanned Indian Meal Analysis'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 overflow-y-auto space-y-4">
          {/* Demo Fallback Badge */}
          {scanResult.requires_api_key_for_live_ai && (
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs flex items-start gap-2">
              <Info size={16} className="shrink-0 text-amber-700 mt-0.5" />
              <div>
                <strong className="font-bold">Smart Demo Mode: </strong>
                <span>
                  Using authentic Indian food knowledge base. Add <code>GEMINI_API_KEY</code> to <code>.dev.vars</code> for live AI photo vision recognition.
                </span>
              </div>
            </div>
          )}

          {/* LABEL AUDIT MODE VIEW */}
          {scanResult.scan_mode === 'label' && scanResult.label_audit && (
            <div className="space-y-3.5">
              <div className="bg-white p-4 rounded-2xl border border-[#1B3830]/10 shadow-xs space-y-2.5">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#D96B27]">
                      Packaged Product Audit
                    </span>
                    <h3 className="text-base font-extrabold text-[#1B3830]">
                      {scanResult.label_audit.product_name}
                    </h3>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full capitalize ${
                      scanResult.label_audit.guna_classification === 'sattvic'
                        ? 'bg-emerald-100 text-emerald-800'
                        : scanResult.label_audit.guna_classification === 'rajasic'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {scanResult.label_audit.guna_classification} Guna
                  </span>
                </div>

                <div className="text-xs text-[#1B3830]/80">
                  Estimated Calories:{' '}
                  <strong className="text-[#D96B27]">
                    ~{scanResult.label_audit.calories_per_serving} kcal
                  </strong>{' '}
                  per pack
                </div>

                {/* Red Flags List */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-xs font-bold text-red-700 flex items-center gap-1">
                    <ShieldAlert size={14} /> Red Flags Detected
                  </span>
                  <ul className="space-y-1 text-xs">
                    {scanResult.label_audit.red_flags.map((flag, idx) => (
                      <li
                        key={idx}
                        className="bg-red-50 text-red-800 p-1.5 rounded-lg border border-red-200/60 flex items-start gap-1.5 text-[11px]"
                      >
                        <span className="font-bold">•</span>
                        <span>{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Ayurvedic Verdict */}
                <div className="bg-[#FAF6F0] p-3 rounded-xl border border-[#1B3830]/10 space-y-1 text-xs">
                  <span className="font-bold text-[#1B3830]">Ayurvedic Verdict:</span>
                  <p className="text-[11px] text-[#1B3830]/80 leading-relaxed">
                    {scanResult.label_audit.ayurvedic_verdict}
                  </p>
                </div>

                {/* Healthier Swap */}
                <div className="bg-[#E7EFEA] p-3 rounded-xl border border-[#80B89D]/40 space-y-1 text-xs">
                  <span className="font-bold text-[#2F5D50] flex items-center gap-1">
                    <Sparkles size={14} /> Healthier Sattvic Swap:
                  </span>
                  <p className="text-[11px] text-[#2F5D50] font-medium leading-relaxed">
                    {scanResult.label_audit.healthier_swap}
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full py-3 bg-[#2F5D50] text-white font-bold text-xs rounded-xl shadow-md"
              >
                Close Audit
              </button>
            </div>
          )}

          {/* MEAL PLATE MODE VIEW */}
          {scanResult.scan_mode === 'plate' && (
            <div className="space-y-4">
              {/* Nutritional Dashboard */}
              <div className="bg-white p-3.5 rounded-2xl border border-[#1B3830]/10 shadow-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1B3830]">Nutritional Totals</span>
                  <div className="flex items-center gap-2">
                    {isUpdating && (
                      <span className="text-[10px] text-amber-600 animate-pulse font-medium">
                        Re-calculating...
                      </span>
                    )}
                    <span className="text-base font-extrabold text-[#D96B27]">
                      {analysis.total_calories} kcal
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5 text-center pt-1 border-t border-[#1B3830]/5">
                  <div className="bg-[#FAF6F0] p-1.5 rounded-lg">
                    <span className="block text-[10px] text-[#1B3830]/60">Protein</span>
                    <strong className="text-xs text-[#2F5D50]">{analysis.total_protein_g}g</strong>
                  </div>
                  <div className="bg-[#FAF6F0] p-1.5 rounded-lg">
                    <span className="block text-[10px] text-[#1B3830]/60">Carbs</span>
                    <strong className="text-xs text-[#2F5D50]">{analysis.total_carbs_g}g</strong>
                  </div>
                  <div className="bg-[#FAF6F0] p-1.5 rounded-lg">
                    <span className="block text-[10px] text-[#1B3830]/60">Fat</span>
                    <strong className="text-xs text-[#2F5D50]">{analysis.total_fat_g}g</strong>
                  </div>
                  <div className="bg-[#FAF6F0] p-1.5 rounded-lg">
                    <span className="block text-[10px] text-[#1B3830]/60">Fiber</span>
                    <strong className="text-xs text-[#2F5D50]">{analysis.total_fiber_g}g</strong>
                  </div>
                </div>
              </div>

              {/* Thermal Virya & Doshas */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                {/* Virya Meter */}
                <div className="bg-white p-3 rounded-2xl border border-[#1B3830]/10 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-[#1B3830]">
                    <Flame size={14} className="text-[#D96B27]" />
                    <span>Plate Virya</span>
                  </div>
                  <div className="my-1.5">
                    <span className="text-xs font-bold text-[#1B3830] block">
                      {analysis.virya_classification}
                    </span>
                    <span className="text-[10px] text-[#1B3830]/60">
                      Score: {analysis.net_virya_score > 0 ? `+${analysis.net_virya_score}` : analysis.net_virya_score}
                    </span>
                  </div>
                </div>

                {/* Dosha Impact */}
                <div className="bg-white p-3 rounded-2xl border border-[#1B3830]/10 shadow-xs space-y-1">
                  <span className="text-[11px] font-bold text-[#1B3830] block">Dosha Impact</span>
                  <div className="flex flex-col gap-1 text-[10px]">
                    <span className="text-[#6B5B95] font-semibold">
                      V: {analysis.dosha_impact.vata.label}
                    </span>
                    <span className="text-[#D96B27] font-semibold">
                      P: {analysis.dosha_impact.pitta.label}
                    </span>
                    <span className="text-[#2F5D50] font-semibold">
                      K: {analysis.dosha_impact.kapha.label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Viruddha Ahara Warnings */}
              {analysis.viruddha_alerts.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#D96B27]">
                    <AlertTriangle size={15} />
                    <span>Viruddha Ahara Detected ({analysis.viruddha_alerts.length})</span>
                  </div>
                  {analysis.viruddha_alerts.map((alert) => (
                    <div
                      key={alert.rule_code}
                      className="bg-[#FDF0ED] border border-[#D96B27]/40 rounded-xl p-3 text-xs space-y-1"
                    >
                      <strong className="text-[#D96B27] block">{alert.title}</strong>
                      <p className="text-[11px] text-[#1B3830]/80 leading-relaxed">
                        {alert.explanation}
                      </p>
                      <div className="bg-white/80 p-1.5 rounded-lg text-[10px] text-[#2F5D50] font-medium mt-1">
                        ✦ Remedy: {alert.remedy}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 1-Tap Portion & Ghee Tuner */}
              <div className="bg-white p-3.5 rounded-2xl border border-[#1B3830]/10 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#1B3830]">Tune Portions & Cooking</h4>
                  <button
                    onClick={() => setShowAddDish(!showAddDish)}
                    className="text-[11px] font-semibold text-[#2F5D50] hover:underline flex items-center gap-1"
                  >
                    <Plus size={13} />
                    <span>Add Dish</span>
                  </button>
                </div>

                {/* Add Dish Search Picker */}
                {showAddDish && (
                  <div className="p-2.5 bg-[#FAF6F0] rounded-xl border border-[#1B3830]/10 space-y-2 text-xs">
                    <input
                      type="text"
                      placeholder="Type dish name (e.g. Paratha, Dal, Raita)..."
                      value={dishSearch}
                      onChange={(e) => setDishSearch(e.target.value)}
                      className="w-full p-2 bg-white rounded-lg border border-[#1B3830]/15 text-xs text-[#1B3830]"
                    />
                    {filteredFoods.length > 0 && (
                      <div className="max-h-32 overflow-y-auto space-y-1">
                        {filteredFoods.map((f) => (
                          <div
                            key={f.id}
                            onClick={() => addDish(f)}
                            className="p-1.5 bg-white hover:bg-[#E7EFEA] rounded-lg cursor-pointer flex items-center justify-between text-xs"
                          >
                            <span className="font-medium text-[#1B3830]">{f.name}</span>
                            <span className="text-[10px] text-[#1B3830]/60">
                              +{f.calories_kcal} kcal
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Item List with +/- 0.5 step controls */}
                <div className="space-y-1.5">
                  {items.map((it) => (
                    <div
                      key={it.food_id}
                      className="bg-[#FAF6F0] p-2 rounded-xl flex items-center justify-between text-xs"
                    >
                      <div className="truncate mr-2">
                        <span className="font-bold text-[#1B3830]">{it.name}</span>
                        <span className="text-[10px] text-[#1B3830]/60 ml-1">
                          ({it.unit})
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 bg-white p-0.5 rounded-lg border border-[#1B3830]/10">
                        <button
                          onClick={() => updateQuantity(it.food_id, -0.5)}
                          className="w-5 h-5 bg-[#FAF6F0] text-[#2F5D50] rounded flex items-center justify-center font-bold"
                        >
                          <Minus size={11} />
                        </button>
                        <span className="w-6 text-center font-bold text-xs">
                          {it.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(it.food_id, 0.5)}
                          className="w-5 h-5 bg-[#2F5D50] text-white rounded flex items-center justify-center font-bold"
                        >
                          <Plus size={11} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Cooking Style & Meal Time Selectors */}
                <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-[#1B3830]/5">
                  <div>
                    <label className="block text-[10px] font-bold text-[#1B3830]/70 mb-1">
                      Cooking Style
                    </label>
                    <div className="grid grid-cols-2 gap-1 bg-[#FAF6F0] p-0.5 rounded-lg text-[10px]">
                      <button
                        onClick={() => handleCookingStyleChange('home')}
                        className={`py-1 rounded font-semibold transition-colors ${
                          cookingStyle === 'home'
                            ? 'bg-[#2F5D50] text-white'
                            : 'text-[#1B3830]/70'
                        }`}
                      >
                        Home
                      </button>
                      <button
                        onClick={() => handleCookingStyleChange('restaurant_ghee')}
                        className={`py-1 rounded font-semibold transition-colors ${
                          cookingStyle === 'restaurant_ghee'
                            ? 'bg-[#D96B27] text-white'
                            : 'text-[#1B3830]/70'
                        }`}
                      >
                        Extra Ghee
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#1B3830]/70 mb-1">
                      Meal Time
                    </label>
                    <select
                      value={mealTime}
                      onChange={(e) => handleMealTimeChange(e.target.value as MealTime)}
                      className="w-full text-[11px] font-semibold bg-[#FAF6F0] p-1.5 rounded-lg border border-[#1B3830]/10 text-[#1B3830]"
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
                <div className="bg-[#FAF6F0] p-3 rounded-2xl border border-[#2F5D50]/20 space-y-1.5">
                  <span className="text-xs font-bold text-[#2F5D50] flex items-center gap-1">
                    <Sparkles size={14} /> Balance This Meal (Anupana)
                  </span>
                  <ul className="space-y-1 text-[11px] text-[#1B3830]/80">
                    {analysis.anupana_remedies.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="font-bold text-[#2F5D50]">✦</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Log Meal CTA Button */}
              <button
                onClick={handleLogMeal}
                disabled={isLogging || items.length === 0}
                className="w-full py-3.5 bg-[#2F5D50] hover:bg-[#1B3830] disabled:bg-gray-400 text-white font-bold text-xs rounded-2xl shadow-lg flex items-center justify-center gap-2 active:scale-98 transition-all"
              >
                {isLogging ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Logging to D1 & Updating Avatar...</span>
                  </>
                ) : (
                  <>
                    <span>Log Meal & Update My Avatar</span>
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
