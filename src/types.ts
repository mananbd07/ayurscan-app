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
}

export interface PlateAnalysisRequest {
  items: PlateInputItem[];
  cooking_style?: CookingStyle;
  meal_time?: MealTime;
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
}
