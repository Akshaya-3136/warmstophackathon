import type { AuthUser, WarmStopSnapshot } from '../types.ts';

const TOKEN_KEY = 'warmstop_auth_token';
const USER_KEY = 'warmstop_auth_user';
const SNAPSHOT_CACHE_KEY = 'warmstop_cached_snapshot';

export function saveCachedSnapshot(snapshot: WarmStopSnapshot): void {
  try {
    localStorage.setItem(SNAPSHOT_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage quota errors
  }
}

export function loadCachedSnapshot(): WarmStopSnapshot | null {
  try {
    const raw = localStorage.getItem(SNAPSHOT_CACHE_KEY);
    return raw ? (JSON.parse(raw) as WarmStopSnapshot) : null;
  } catch {
    return null;
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(token: string, user: AuthUser): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // ignore storage quota errors
  }
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(path, {
    ...options,
    headers,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export async function fetchSnapshot(): Promise<WarmStopSnapshot> {
  try {
    const data = await apiRequest<WarmStopSnapshot>('/api/snapshot');
    saveCachedSnapshot(data);
    return data;
  } catch (err) {
    const cached = loadCachedSnapshot();
    if (cached) return cached;
    throw err;
  }
}

export function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Not yet confirmed';
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'Not yet confirmed';
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Not yet confirmed';
  }
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface AwsDemoShelterResponse {
  source: string;
  demoOnly: boolean;
  shelter: {
    shelterID: string;
    shelterName: string;
    city: string;
    state: string;
    availableBeds: number;
    totalBeds: number;
    status: string;
  } | null;
}

export async function fetchAwsDemoShelter(): Promise<AwsDemoShelterResponse> {
  return apiRequest<AwsDemoShelterResponse>('/api/aws/demo-shelter');
}
