import type {
  FoodItem,
  PlateAnalysisRequest,
  PlateAnalysisResult,
  ScanFoodResponse,
  AuthMeResponse,
  AvatarStateRecord,
  MealLog,
  CookingStyle,
  MealTime,
  ScanMode
} from '../types';

const API_BASE = '/api';

export async function getHealth(): Promise<{ ok: boolean; service: string; food_count: number }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error('Health check failed');
  return res.json();
}

export async function getFoods(params?: {
  q?: string;
  category?: string;
  virya?: string;
}): Promise<FoodItem[]> {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.category) query.set('category', params.category);
  if (params?.virya) query.set('virya', params.virya);

  const res = await fetch(`${API_BASE}/foods?${query.toString()}`);
  if (!res.ok) throw new Error('Failed to load foods');
  return res.json();
}

export async function getFoodBySlug(slug: string): Promise<FoodItem> {
  const res = await fetch(`${API_BASE}/foods/${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`Failed to load food "${slug}"`);
  return res.json();
}

export async function analyzePlateRules(req: PlateAnalysisRequest): Promise<PlateAnalysisResult> {
  const res = await fetch(`${API_BASE}/analyze-plate-rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req)
  });
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || 'Plate analysis failed');
  }
  return res.json();
}

export async function scanFoodImage(formData: FormData): Promise<ScanFoodResponse> {
  const res = await fetch(`${API_BASE}/scan-food`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || 'Food scan failed');
  }
  return res.json();
}

export async function createMeal(payload: {
  items: any[];
  cooking_style?: CookingStyle;
  meal_type?: string;
  meal_time?: MealTime;
  scan_mode?: ScanMode;
  image_key?: string | null;
  notes?: string;
}): Promise<{ ok: boolean; meal_id: number; analysis: PlateAnalysisResult; avatar_state: AvatarStateRecord }> {
  const res = await fetch(`${API_BASE}/meals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || 'Failed to log meal');
  }
  return res.json();
}

export async function getMeals(): Promise<MealLog[]> {
  const res = await fetch(`${API_BASE}/meals`);
  if (!res.ok) throw new Error('Failed to fetch meals');
  return res.json();
}

export async function deleteMeal(id: number): Promise<{ ok: boolean; avatar_state: AvatarStateRecord }> {
  const res = await fetch(`${API_BASE}/meals/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error('Failed to delete meal');
  return res.json();
}

export async function getAuthMe(): Promise<AuthMeResponse> {
  const res = await fetch(`${API_BASE}/auth/me`);
  if (!res.ok) throw new Error('Failed to fetch auth state');
  return res.json();
}

export async function login(payload: { email: string; password: string }): Promise<AuthMeResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || 'Login failed');
  }
  return res.json();
}

export async function signup(payload: { name: string; email: string; password: string; city?: string }): Promise<AuthMeResponse> {
  const res = await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || 'Signup failed');
  }
  return res.json();
}

export async function logout(): Promise<{ ok: boolean }> {
  const res = await fetch(`${API_BASE}/auth/logout`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error('Logout failed');
  return res.json();
}

export async function submitPrakritiQuiz(payload: {
  answers: ('vata' | 'pitta' | 'kapha')[];
  daily_calorie_target?: number;
  city?: string;
}): Promise<AuthMeResponse> {
  const res = await fetch(`${API_BASE}/profile/prakriti`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || 'Failed to submit quiz');
  }
  return res.json();
}

export async function logVoiceMeal(payload: {
  transcript: string;
  meal_type?: string;
  cooking_style?: CookingStyle;
}): Promise<ScanFoodResponse> {
  const res = await fetch(`${API_BASE}/voice-log`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || 'Voice logging failed');
  }
  return res.json();
}

export async function getTodayDashboard(): Promise<any> {
  const res = await fetch(`${API_BASE}/dashboard/today`);
  if (!res.ok) throw new Error('Failed to load dashboard');
  return res.json();
}
