const API_BASE = import.meta.env.VITE_API_URL || 'https://url-shortener-production-5e5f.up.railway.app';

export interface URLData {
  id: number;
  original_url: string;
  short_code: string;
  short_url: string;
  created_at: string;
  click_count: number;
}

export interface URLListResponse {
  urls: URLData[];
  total: number;
}

export interface Analytics {
  short_code: string;
  original_url: string;
  created_at: string;
  total_clicks: number;
  browsers: Record<string, number>;
  operating_systems: Record<string, number>;
  devices: Record<string, number>;
  referrers: Record<string, number>;
  clicks_by_date: Record<string, number>;
}

export async function shortenUrl(url: string, customCode?: string): Promise<URLData> {
  const response = await fetch(`${API_BASE}/api/shorten`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, custom_code: customCode || null }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Failed to shorten URL');
  }
  return response.json();
}

export async function getUrls(): Promise<URLListResponse> {
  const response = await fetch(`${API_BASE}/api/urls`);
  if (!response.ok) throw new Error('Failed to fetch URLs');
  return response.json();
}

export async function getAnalytics(shortCode: string): Promise<Analytics> {
  const response = await fetch(`${API_BASE}/api/analytics/${shortCode}`);
  if (!response.ok) throw new Error('Failed to fetch analytics');
  return response.json();
}

export async function deleteUrl(shortCode: string): Promise<void> {
  const response = await fetch(`${API_BASE}/api/urls/${shortCode}`, {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Failed to delete URL');
}
