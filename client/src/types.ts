export type ViryaType = 'ushna' | 'sheeta' | 'neutral';
export type CookingStyle = 'home' | 'restaurant_ghee';
export type MealTime = 'morning' | 'afternoon' | 'evening' | 'dinner';
export type ScanMode = 'plate' | 'label' | 'voice' | 'manual';
export type PrakritiType = 'vata' | 'pitta' | 'kapha' | 'balanced';
export type RituSeason = 'shishira' | 'vasanta' | 'grishma' | 'varsha' | 'sharad' | 'hemanta';

export interface FoodItem {
  id: number;
  name: string;
  hindi_name: string;
  slug: string;
  aliases: string[];
  category: 'roti_bread' | 'dal_legume' | 'sabzi' | 'rice_biryani' | 'breakfast' | 'snack_chaat' | 'dairy_drink' | 'sweet' | 'fruit' | 'protein';
  default_unit: string;
  serving_grams: number;
  calories_kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  virya: ViryaType;
  virya_intensity: number;
  rasa: string[];
  guna: string[];
  vata_effect: number;
  pitta_effect: number;
  kapha_effect: number;
  anupana_tip: string;
  best_time: 'morning' | 'afternoon' | 'evening' | 'anytime';
  avoid_at_night: number;
  food_tags: string[];
}

export interface PlateInputItem {
  food_id: number;
  quantity: number;
  detected_name?: string;
  unit_label?: string;
  calories_kcal?: number;
  virya?: ViryaType;
  vata_effect?: number;
  pitta_effect?: number;
  kapha_effect?: number;
}

export interface PlateAnalysisRequest {
  items: PlateInputItem[];
  cooking_style?: CookingStyle;
  meal_time?: MealTime;
  user_prakriti?: {
    primary: PrakritiType;
    secondary?: PrakritiType | null;
  };
}

export interface ViruddhaAlert {
  rule_code: string;
  severity: 'warning' | 'caution';
  title: string;
  explanation: string;
  remedy: string;
  triggered_by: string[];
}

export interface DoshaDelta {
  delta: number;
  label: string;
  direction: 'pacifying' | 'neutral' | 'aggravating';
}

export interface ItemBreakdown {
  food_id: number;
  name: string;
  hindi_name: string;
  quantity: number;
  unit: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  virya: ViryaType;
  virya_intensity: number;
}

export interface PlateAnalysisResult {
  cooking_style: CookingStyle;
  meal_time: MealTime;
  total_calories: number;
  total_protein_g: number;
  total_carbs_g: number;
  total_fat_g: number;
  total_fiber_g: number;
  net_virya_score: number;
  virya_classification: 'Sheeta (Cooling)' | 'Balanced' | 'Mildly Ushna (Warming)' | 'Strongly Ushna (Heating)';
  dosha_impact: {
    vata: DoshaDelta;
    pitta: DoshaDelta;
    kapha: DoshaDelta;
  };
  viruddha_alerts: ViruddhaAlert[];
  anupana_remedies: string[];
  items_breakdown: ItemBreakdown[];
  personal_alignment_score?: number;
  personal_insight?: string;
}

export interface VisionDetectedItem {
  name: string;
  hindi_name?: string;
  estimated_unit?: string;
  quantity: number;
  cooking_style_hint?: 'home' | 'restaurant_ghee';
  estimated_calories_if_unknown?: number;
  estimated_virya_if_unknown?: ViryaType;
}

export interface LabelAuditResult {
  product_name: string;
  calories_per_serving: number;
  red_flags: string[];
  guna_classification: 'sattvic' | 'rajasic' | 'tamasic';
  ayurvedic_verdict: string;
  healthier_swap: string;
}

export interface ScanFoodResponse {
  ok: boolean;
  vision_mode: 'gemini_live' | 'demo_fallback' | 'voice_parsed';
  requires_api_key_for_live_ai: boolean;
  vision_error_reason?: string | null;
  vision_model?: string | null;
  image_key: string | null;
  image_url: string | null;
  scan_mode: ScanMode;
  plate_notes?: string;
  detected_items: VisionDetectedItem[];
  label_audit: LabelAuditResult | null;
  analysis: PlateAnalysisResult;
}

export interface AvatarStateRecord {
  short_term_mood: 'radiant' | 'balanced' | 'warm_agitated' | 'sluggish_heavy' | 'dry_restless';
  thermal_aura: 'cool' | 'balanced' | 'warm' | 'hot';
  heat_load_48h: number;
  ojas_score: number;
  long_term_physique_index: number;
  healthy_streak_days: number;
  updated_at: string;
  status_narrative?: string;
}

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  prakriti_primary: PrakritiType;
  prakriti_secondary: PrakritiType | null;
  vata_score: number;
  pitta_score: number;
  kapha_score: number;
  daily_calorie_target: number;
  city: string;
  created_at: string;
}

export interface AuthMeResponse {
  authenticated: boolean;
  user: UserRecord | null;
  avatar_state: AvatarStateRecord;
  guest_id?: string;
}

export interface MealLogItem {
  id: number;
  meal_log_id: number;
  food_id: number | null;
  detected_name: string;
  unit_label: string;
  quantity: number;
  calories_kcal: number;
  virya: string;
  vata_effect: number;
  pitta_effect: number;
  kapha_effect: number;
}

export interface MealLog {
  id: number;
  user_id: number | null;
  guest_session_id: string | null;
  image_key: string | null;
  meal_type: 'breakfast' | 'lunch' | 'snack' | 'dinner';
  cooking_style: CookingStyle;
  scan_mode: ScanMode;
  total_calories: number;
  total_protein_g: number;
  total_carbs_g: number;
  total_fat_g: number;
  net_virya_score: number;
  net_vata_delta: number;
  net_pitta_delta: number;
  net_kapha_delta: number;
  viruddha_alerts: ViruddhaAlert[];
  ai_summary: string | null;
  personal_alignment_score: number;
  ritu_season: string;
  notes: string;
  logged_at: string;
  items: MealLogItem[];
}
