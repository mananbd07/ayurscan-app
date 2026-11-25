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

export const NATIVE_API_BASE = 'https://mananbidawatka.xyz/ayurscan';
const NATIVE_GUEST_STORAGE_KEY = 'ayurscan_native_guest_id';

export function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as any).Capacitor;
  if (Boolean(cap?.isNativePlatform?.())) return true;
  if (window.location.protocol === 'capacitor:' || window.location.protocol === 'ionic:') return true;
  if (window.location.origin === 'https://localhost') return true;
  return false;
}

export function getBasePath(): string {
  if (isCapacitorNative()) {
    return NATIVE_API_BASE;
  }
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/ayurscan')) {
    return '/ayurscan';
  }
  return '';
}

export function apiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${getBasePath()}/api${cleanPath}`;
}

export function resolveImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const base = getBasePath();
  if (base && path.startsWith(`${base}/`)) {
    return path;
  }
  if (path.startsWith('/ayurscan/')) {
    return isCapacitorNative() ? `https://mananbidawatka.xyz${path}` : path;
  }
  if (path.startsWith('/images/')) {
    return `${base}${path}`;
  }
  if (path.startsWith('meals/') || path.startsWith('images/')) {
    const cleaned = path.startsWith('images/') ? `/${path}` : `/images/${path}`;
    return `${base}${cleaned}`;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalized}`;
}

function getNativeGuestId(): string | null {
  if (typeof window === 'undefined' || !isCapacitorNative()) return null;
  try {
    let gid = localStorage.getItem(NATIVE_GUEST_STORAGE_KEY);
    if (!gid) {
      const rand =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '')
          : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
      gid = `guest_cap_${rand}`;
      localStorage.setItem(NATIVE_GUEST_STORAGE_KEY, gid);
    }
    return gid;
  } catch {
    return null;
  }
}

async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const nativeGuestId = getNativeGuestId();
  if (nativeGuestId && !headers.has('X-Guest-Id')) {
    headers.set('X-Guest-Id', nativeGuestId);
  }
  return fetch(apiUrl(path), {
    ...init,
    headers,
    credentials: 'include'
  });
}

export async function getHealth(): Promise<{
  ok: boolean;
  service: string;
  food_count: number;
  vision_ai_configured?: boolean;
}> {
  const res = await apiFetch('/health');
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

  const qs = query.toString();
  const res = await apiFetch(qs ? `/foods?${qs}` : '/foods');
  if (!res.ok) throw new Error('Failed to load foods');
  return res.json();
}

export async function getFoodBySlug(slug: string): Promise<FoodItem> {
  const res = await apiFetch(`/foods/${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`Failed to load food "${slug}"`);
  return res.json();
}

export async function analyzePlateRules(req: PlateAnalysisRequest): Promise<PlateAnalysisResult> {
  const res = await apiFetch('/analyze-plate-rules', {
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
  const res = await apiFetch('/scan-food', {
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
  const res = await apiFetch('/meals', {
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
  const res = await apiFetch('/meals');
  if (!res.ok) throw new Error('Failed to fetch meals');
  return res.json();
}

export async function deleteMeal(id: number): Promise<{ ok: boolean; avatar_state: AvatarStateRecord }> {
  const res = await apiFetch(`/meals/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error('Failed to delete meal');
  return res.json();
}

export async function getAuthMe(): Promise<AuthMeResponse> {
  const res = await apiFetch('/auth/me');
  if (!res.ok) throw new Error('Failed to fetch auth state');
  return res.json();
}

export async function login(payload: { email: string; password: string }): Promise<AuthMeResponse> {
  const res = await apiFetch('/auth/login', {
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
  const res = await apiFetch('/auth/signup', {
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
  const res = await apiFetch('/auth/logout', {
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
  const res = await apiFetch('/profile/prakriti', {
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
  const res = await apiFetch('/voice-log', {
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
  const res = await apiFetch('/dashboard/today');
  if (!res.ok) throw new Error('Failed to load dashboard');
  return res.json();
}
