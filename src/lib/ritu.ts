import type { RituSeason, ViryaType, MealTime } from '../types';

export interface RituContext {
  season: RituSeason;
  hindi_name: string;
  sanskrit_name: string;
  season_months: string;
  favored_virya: ViryaType;
  dosha_tendency: string;
  practical_tip: string;
  current_meal_time: MealTime;
  temp_celsius: number | null;
  city: string;
}

export function getCurrentISTDate(): { month: number; day: number; hour: number } {
  // Current time in IST (UTC+5:30)
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istTime = new Date(now.getTime() + istOffset);
  return {
    month: istTime.getUTCMonth() + 1, // 1 - 12
    day: istTime.getUTCDate(),
    hour: istTime.getUTCHours()
  };
}

export function getMealTimeFromHour(hour: number): MealTime {
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 16) return 'afternoon';
  if (hour >= 16 && hour < 19) return 'evening';
  return 'dinner';
}

export function calculateIndianRitu(month: number, day: number): {
  season: RituSeason;
  hindi_name: string;
  sanskrit_name: string;
  season_months: string;
  favored_virya: ViryaType;
  dosha_tendency: string;
  practical_tip: string;
} {
  // Month-day mapped to Indian 6 Rutus:
  // Shishira: Jan 15 - Mar 14 (Late Winter)
  // Vasanta: Mar 15 - May 14 (Spring)
  // Grishma: May 15 - Jul 14 (Summer)
  // Varsha: Jul 15 - Sep 14 (Monsoon)
  // Sharad: Sep 15 - Nov 14 (Autumn)
  // Hemanta: Nov 15 - Jan 14 (Early Winter)

  const md = month * 100 + day;

  if (md >= 115 && md <= 314) {
    return {
      season: 'shishira',
      hindi_name: 'शिशिर ऋतु (Late Winter)',
      sanskrit_name: 'Shishira',
      season_months: 'Mid Jan – Mid Mar',
      favored_virya: 'ushna',
      dosha_tendency: 'Kapha accumulates due to damp cold; Vata pacified by warmth.',
      practical_tip: 'Favor warm warming spices (ginger, black pepper, cinnamon), hot vegetable stews, and roasted nuts.'
    };
  } else if (md >= 315 && md <= 514) {
    return {
      season: 'vasanta',
      hindi_name: 'वसन्त ऋतु (Spring)',
      sanskrit_name: 'Vasanta',
      season_months: 'Mid Mar – Mid May',
      favored_virya: 'ushna',
      dosha_tendency: 'Kapha liquefies in rising heat causing allergies and sluggish Agni.',
      practical_tip: 'Favor light, dry, bitter & pungent foods (barley, moong dal, ginger tea); avoid heavy sweet dairy & fried foods.'
    };
  } else if (md >= 515 && md <= 714) {
    return {
      season: 'grishma',
      hindi_name: 'ग्रीष्म ऋतु (Summer)',
      sanskrit_name: 'Grishma',
      season_months: 'Mid May – Mid Jul',
      favored_virya: 'sheeta',
      dosha_tendency: 'Pitta surges, body strength & Agni become delicate.',
      practical_tip: 'Favor sweet, cooling, unctuous foods: tender coconut water, sweet lassi, cucumber, sattu, and soaked almonds.'
    };
  } else if (md >= 715 && md <= 914) {
    return {
      season: 'varsha',
      hindi_name: 'वर्षा ऋतु (Monsoon)',
      sanskrit_name: 'Varsha',
      season_months: 'Mid Jul – Mid Sep',
      favored_virya: 'neutral',
      dosha_tendency: 'Vata aggravates and digestive Agni is at its weakest due to atmospheric moisture.',
      practical_tip: 'Drink boiled warm water, light khichdi with ghee, hing and ginger; avoid heavy raw leafy greens and street food.'
    };
  } else if (md >= 915 && md <= 1114) {
    return {
      season: 'sharad',
      hindi_name: 'शरद ऋतु (Autumn)',
      sanskrit_name: 'Sharad',
      season_months: 'Mid Sep – Mid Nov',
      favored_virya: 'sheeta',
      dosha_tendency: 'Pitta peaks as monsoon clouds clear and intense sun shines.',
      practical_tip: 'Favor sweet, bitter and astringent tastes: ghee, basmati rice, amla, and cooling fennel tea; avoid pungent fermented pickles.'
    };
  } else {
    // Hemanta: Nov 15 - Jan 14
    return {
      season: 'hemanta',
      hindi_name: 'हेमन्त ऋतु (Early Winter)',
      sanskrit_name: 'Hemanta',
      season_months: 'Mid Nov – Mid Jan',
      favored_virya: 'ushna',
      dosha_tendency: 'Digestive Agni is naturally strongest (Tikshna Agni) to generate body heat.',
      practical_tip: 'Agni is high! Nourishing rich foods like bajra roti, til-gud, warm milk with nutmeg, and ghee parathas are easily assimilated.'
    };
  }
}

export async function getRituContext(city = 'Jaipur'): Promise<RituContext> {
  const { month, day, hour } = getCurrentISTDate();
  const mealTime = getMealTimeFromHour(hour);
  const ritu = calculateIndianRitu(month, day);

  let tempCelsius: number | null = null;

  // Strict 3-second non-blocking Open-Meteo weather check
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);

    // Default to Jaipur coords (26.9124, 75.7873) or geocode if possible
    let lat = 26.9124;
    let lon = 75.7873;
    if (city.toLowerCase().includes('delhi')) {
      lat = 28.6139;
      lon = 77.2090;
    } else if (city.toLowerCase().includes('bengaluru') || city.toLowerCase().includes('bangalore')) {
      lat = 12.9716;
      lon = 77.5946;
    } else if (city.toLowerCase().includes('mumbai')) {
      lat = 19.0760;
      lon = 72.8777;
    }

    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m`;
    const resp = await fetch(weatherUrl, { signal: controller.signal });
    clearTimeout(timer);

    if (resp.ok) {
      const data = (await resp.json()) as { current?: { temperature_2m?: number } };
      if (typeof data.current?.temperature_2m === 'number') {
        tempCelsius = Math.round(data.current.temperature_2m * 10) / 10;
      }
    }
  } catch {
    // Graceful fallback without delaying response
    tempCelsius = null;
  }

  return {
    ...ritu,
    current_meal_time: mealTime,
    temp_celsius: tempCelsius,
    city
  };
}
