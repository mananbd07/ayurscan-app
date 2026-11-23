import type {
  FoodRow,
  FoodItem,
  IncompatibleRuleRow,
  CookingStyle,
  MealTime,
  PlateAnalysisResult,
  ViruddhaAlert,
  ItemBreakdown,
  DoshaDelta
} from '../types';

export interface AnalyzePlateOptions {
  cookingStyle?: CookingStyle;
  mealTime?: MealTime;
}

export interface ItemWithFood {
  food: FoodItem;
  quantity: number;
}

const RICH_CATEGORIES = new Set([
  'roti_bread',
  'dal_legume',
  'sabzi',
  'rice_biryani',
  'snack_chaat',
  'protein'
]);

function isRichDish(food: FoodItem): boolean {
  if (RICH_CATEGORIES.has(food.category)) return true;
  if (food.fat_g >= 4.0) return true;
  return food.food_tags.some((tag) =>
    ['fried', 'deep_fried', 'ghee', 'heavy', 'cream', 'butter'].includes(tag)
  );
}

function getDoshaDescriptor(
  dosha: 'Vata' | 'Pitta' | 'Kapha',
  delta: number
): DoshaDelta {
  const rounded = Math.round(delta * 10) / 10;
  if (rounded <= -1.0) {
    return {
      delta: rounded,
      label: dosha === 'Vata' ? 'Calms Vata' : `Pacifies ${dosha}`,
      direction: 'pacifying'
    };
  }
  if (rounded >= 1.0) {
    return {
      delta: rounded,
      label: `Aggravates ${dosha}`,
      direction: 'aggravating'
    };
  }
  return {
    delta: rounded,
    label: `Balanced ${dosha}`,
    direction: 'neutral'
  };
}

export function parseFoodJsonFields(row: FoodRow): FoodItem {
  const safeParseArray = (raw: string): string[] => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const { aliases_json, rasa_json, guna_json, food_tags_json, ...rest } = row;

  return {
    ...rest,
    aliases: safeParseArray(aliases_json),
    rasa: safeParseArray(rasa_json),
    guna: safeParseArray(guna_json),
    food_tags: safeParseArray(food_tags_json)
  };
}

export function analyzePlate(
  items: ItemWithFood[],
  rules: IncompatibleRuleRow[],
  options: AnalyzePlateOptions = {}
): PlateAnalysisResult {
  const cookingStyle = options.cookingStyle || 'home';
  const mealTime = options.mealTime || 'afternoon';
  const isRestaurant = cookingStyle === 'restaurant_ghee';

  let totalCalories = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;
  let totalFiber = 0;

  let rawViryaSum = 0;
  let rawVataDelta = 0;
  let rawPittaDelta = 0;
  let rawKaphaDelta = 0;

  const itemsBreakdown: ItemBreakdown[] = [];
  const tagToFoodNames: Record<string, Set<string>> = {};

  const addTagMapping = (tag: string, foodName: string) => {
    if (!tagToFoodNames[tag]) {
      tagToFoodNames[tag] = new Set();
    }
    tagToFoodNames[tag].add(foodName);
  };

  // Process each food item on the plate
  for (const { food, quantity } of items) {
    if (quantity <= 0) continue;

    const rich = isRichDish(food);
    // Cooking style multiplier: +25% calories and +6g fat per rich dish
    const itemCalories = isRestaurant && rich
      ? food.calories_kcal * 1.25 * quantity
      : food.calories_kcal * quantity;

    const itemFat = isRestaurant && rich
      ? (food.fat_g + 6.0) * quantity
      : food.fat_g * quantity;

    const itemProtein = food.protein_g * quantity;
    const itemCarbs = food.carbs_g * quantity;
    const itemFiber = food.fiber_g * quantity;

    totalCalories += itemCalories;
    totalProtein += itemProtein;
    totalCarbs += itemCarbs;
    totalFat += itemFat;
    totalFiber += itemFiber;

    // Virya calculation: ushna = +intensity, sheeta = -intensity, neutral = 0
    let viryaScorePerUnit = 0;
    if (food.virya === 'ushna') {
      viryaScorePerUnit = food.virya_intensity;
    } else if (food.virya === 'sheeta') {
      viryaScorePerUnit = -food.virya_intensity;
    }
    rawViryaSum += viryaScorePerUnit * quantity;

    // Dosha calculations
    rawVataDelta += food.vata_effect * quantity;
    rawPittaDelta += food.pitta_effect * quantity;
    rawKaphaDelta += food.kapha_effect * quantity;

    itemsBreakdown.push({
      food_id: food.id,
      name: food.name,
      hindi_name: food.hindi_name,
      quantity,
      unit: food.default_unit,
      calories: Math.round(itemCalories * 10) / 10,
      protein_g: Math.round(itemProtein * 10) / 10,
      carbs_g: Math.round(itemCarbs * 10) / 10,
      fat_g: Math.round(itemFat * 10) / 10,
      fiber_g: Math.round(itemFiber * 10) / 10,
      virya: food.virya,
      virya_intensity: food.virya_intensity
    });

    // Populate tags for Viruddha Ahara rule checking
    for (const tag of food.food_tags) {
      addTagMapping(tag, food.name);
    }

    // Specific tag aliases for rule checking
    if (food.category === 'dairy_drink' || food.food_tags.includes('curd') || food.food_tags.includes('milk')) {
      addTagMapping('dairy_milk_curd', food.name);
    }
    if (food.slug === 'banana' || food.food_tags.includes('banana')) {
      addTagMapping('banana', food.name);
    }
    if (food.food_tags.includes('fried') || food.food_tags.includes('deep_fried')) {
      addTagMapping('deep_fried', food.name);
    }
    if (food.virya === 'ushna' && food.virya_intensity >= 2) {
      addTagMapping('hot_meal', food.name);
    }
    if (food.best_time === 'afternoon' && food.avoid_at_night === 1) {
      addTagMapping('avoid_night', food.name);
    }
  }

  // If restaurant style, add +0.5 heating Virya & +1 Pitta/Kapha load
  if (isRestaurant && items.length > 0) {
    rawViryaSum += 0.5;
    rawPittaDelta += 1.0;
    rawKaphaDelta += 1.0;
  }

  // Handle meal time: dinner activates night_meal tag
  if (mealTime === 'dinner') {
    addTagMapping('night_meal', 'Dinner (Night Meal)');
  }

  // Classify Net Virya
  const netViryaScore = Math.round(rawViryaSum * 10) / 10;
  let viryaClassification: PlateAnalysisResult['virya_classification'];
  if (netViryaScore <= -1.0) {
    viryaClassification = 'Sheeta (Cooling)';
  } else if (netViryaScore < 1.0) {
    viryaClassification = 'Balanced';
  } else if (netViryaScore < 3.0) {
    viryaClassification = 'Mildly Ushna (Warming)';
  } else {
    viryaClassification = 'Strongly Ushna (Heating)';
  }

  // Check Viruddha Ahara rules
  const viruddhaAlerts: ViruddhaAlert[] = [];
  const seenRuleCodes = new Set<string>();

  for (const rule of rules) {
    const foodsA = tagToFoodNames[rule.tag_a];
    const foodsB = tagToFoodNames[rule.tag_b];

    if (foodsA && foodsB && !seenRuleCodes.has(rule.rule_code)) {
      // Ensure it's not the exact same single item triggering both unless tag_b is night_meal
      const combined = Array.from(new Set([...foodsA, ...foodsB]));
      if (rule.tag_b === 'night_meal' || combined.length >= 2 || foodsA !== foodsB) {
        seenRuleCodes.add(rule.rule_code);
        viruddhaAlerts.push({
          rule_code: rule.rule_code,
          severity: rule.severity,
          title: rule.title,
          explanation: rule.explanation,
          remedy: rule.remedy,
          triggered_by: combined
        });
      }
    }
  }

  // Anupana kitchen remedies: assemble top 2-3 practical tips
  const remediesSet = new Set<string>();

  // Add remedies from any active Viruddha Ahara alerts first
  for (const alert of viruddhaAlerts) {
    if (alert.remedy && remediesSet.size < 3) {
      remediesSet.add(alert.remedy);
    }
  }

  // Add anupana tips from the most potent dishes
  for (const { food } of items) {
    if (remediesSet.size >= 3) break;
    if (food.anupana_tip && food.anupana_tip.trim()) {
      remediesSet.add(food.anupana_tip.trim());
    }
  }

  // Default balancing remedy if none collected
  if (remediesSet.size === 0) {
    remediesSet.add('Sip warm water seasoned with a pinch of roasted cumin and fennel after the meal to support digestive Agni.');
  }

  return {
    cooking_style: cookingStyle,
    meal_time: mealTime,
    total_calories: Math.round(totalCalories * 10) / 10,
    total_protein_g: Math.round(totalProtein * 10) / 10,
    total_carbs_g: Math.round(totalCarbs * 10) / 10,
    total_fat_g: Math.round(totalFat * 10) / 10,
    total_fiber_g: Math.round(totalFiber * 10) / 10,
    net_virya_score: netViryaScore,
    virya_classification: viryaClassification,
    dosha_impact: {
      vata: getDoshaDescriptor('Vata', rawVataDelta),
      pitta: getDoshaDescriptor('Pitta', rawPittaDelta),
      kapha: getDoshaDescriptor('Kapha', rawKaphaDelta)
    },
    viruddha_alerts: viruddhaAlerts,
    anupana_remedies: Array.from(remediesSet).slice(0, 3),
    items_breakdown: itemsBreakdown
  };
}
