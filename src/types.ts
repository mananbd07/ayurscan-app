// Shared Environment & Ayurvedic Domain Types

export interface Env {
  DB: D1Database;
  BUCKET: R2Bucket;
  ASSETS: Fetcher;
  GEMINI_API_KEY?: string;
  SESSION_SECRET?: string;
}

export type ViryaType = 'ushna' | 'sheeta' | 'neutral';
export type CookingStyle = 'home' | 'restaurant_ghee';
export type MealTime = 'morning' | 'afternoon' | 'evening' | 'dinner';
export type ScanMode = 'plate' | 'label' | 'voice' | 'manual';
export type PrakritiType = 'vata' | 'pitta' | 'kapha' | 'balanced';
export type RituSeason = 'shishira' | 'vasanta' | 'grishma' | 'varsha' | 'sharad' | 'hemanta';

export interface FoodRow {
  id: number;
  name: string;
  hindi_name: string;
  slug: string;
  aliases_json: string;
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
  rasa_json: string;
  guna_json: string;
  vata_effect: number;
  pitta_effect: number;
  kapha_effect: number;
  anupana_tip: string;
  best_time: 'morning' | 'afternoon' | 'evening' | 'anytime';
  avoid_at_night: number;
  food_tags_json: string;
}

export interface FoodItem extends Omit<FoodRow, 'aliases_json' | 'rasa_json' | 'guna_json' | 'food_tags_json'> {
  aliases: string[];
  rasa: string[];
  guna: string[];
  food_tags: string[];
}

export interface IncompatibleRuleRow {
  id: number;
  rule_code: string;
  tag_a: string;
  tag_b: string;
  severity: 'warning' | 'caution';
  title: string;
  explanation: string;
  remedy: string;
}

export interface PlateInputItem {
  food_id: number;
  quantity: number;
  detected_name?: string;
  unit_label?: string;
  calories_kcal?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  fiber_g?: number;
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

// Vision & Scanner Types
export interface VisionDetectedItem {
  name: string;
  hindi_name?: string;
  estimated_unit?: string;
  quantity: number;
  cooking_style_hint?: 'home' | 'restaurant_ghee';
  estimated_calories_if_unknown?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  fiber_g?: number;
  estimated_virya_if_unknown?: ViryaType;
  vata_effect?: number;
  pitta_effect?: number;
  kapha_effect?: number;
  anupana_tip?: string;
}

export interface LabelAuditResult {
  product_name: string;
  calories_per_serving: number;
  red_flags: string[];
  guna_classification: 'sattvic' | 'rajasic' | 'tamasic';
  ayurvedic_verdict: string;
  healthier_swap: string;
}

export interface VisionAnalysisResult {
  vision_mode: 'gemini_live' | 'demo_fallback';
  requires_api_key_for_live_ai: boolean;
  vision_error_reason?: string;
  vision_model?: string;
  scan_mode: ScanMode;
  detected_cooking_style?: CookingStyle;
  plate_notes?: string;
  items: VisionDetectedItem[];
  label_audit?: LabelAuditResult;
}

export interface VisionProbeResult {
  ok: boolean;
  model?: string;
  status?: number;
  reason?: string;
}

// Meal Log Types
export interface MealLogRecord {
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
  viruddha_alerts_json: string;
  ai_summary: string | null;
  personal_alignment_score: number;
  ritu_season: string;
  notes: string;
  logged_at: string;
  items?: MealItemRecord[];
}

export interface MealItemRecord {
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

// Avatar State Types
export interface AvatarStateRecord {
  id?: number;
  user_id: number | null;
  guest_session_id: string | null;
  short_term_mood: 'radiant' | 'balanced' | 'warm_agitated' | 'sluggish_heavy' | 'dry_restless';
  thermal_aura: 'cool' | 'balanced' | 'warm' | 'hot';
  heat_load_48h: number;
  ojas_score: number;
  long_term_physique_index: number;
  healthy_streak_days: number;
  updated_at: string;
  status_narrative?: string;
}

// User & Auth Types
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

export interface AuthIdentity {
  userId: number | null;
  user: UserRecord | null;
  guestSessionId: string;
  isGuest: boolean;
}
