import type { GeneratedWebsiteData } from '../types/website';

export interface SavedWebsiteRecord {
  id: string;
  timestamp: number;
  site: GeneratedWebsiteData;
  prompt: string;
}

const STORAGE_KEY = 'veenus_saved_websites_v1';

export function saveGeneratedWebsite(site: GeneratedWebsiteData, prompt: string): void {
  try {
    const existing = loadSavedWebsites();
    const record: SavedWebsiteRecord = {
      id: `site-${Date.now()}`,
      timestamp: Date.now(),
      site,
      prompt: prompt || site.tagline || site.brandName,
    };
    const updated = [record, ...existing.filter((r) => r.site.brandName !== site.brandName)].slice(0, 20);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedWebsites(): SavedWebsiteRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function clearSavedWebsites(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
