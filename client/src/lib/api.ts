import type { FoodItem, PlateAnalysisRequest, PlateAnalysisResult } from '../types';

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
