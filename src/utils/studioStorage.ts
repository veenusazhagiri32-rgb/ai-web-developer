import type {
  LocalUserProfile,
  MediaWorkspaceItem,
  SearchHistoryEntry,
  StudioChatMessage,
  ThemeMode,
} from '../types/studio';
import { safeFetchJson } from './safeApi';

const KEYS = {
  theme: 'buildsmart_theme_v1',
  chatHistory: 'buildsmart_veenus_chat_v1',
  searchHistory: 'buildsmart_search_history_v1',
  profile: 'buildsmart_user_profile_v1',
  mediaLog: 'buildsmart_media_log_v1',
  exportedVersions: 'buildsmart_exported_html_versions_v1',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota / privacy mode errors
  }
}

export function loadThemeMode(): ThemeMode {
  const stored = safeRead<string>(KEYS.theme, 'dark');
  return stored === 'light' ? 'light' : 'dark';
}

export function saveThemeMode(theme: ThemeMode): void {
  safeWrite(KEYS.theme, theme);
}

export function loadChatHistory(): StudioChatMessage[] {
  return safeRead<StudioChatMessage[]>(KEYS.chatHistory, []);
}

export function saveChatHistory(messages: StudioChatMessage[]): void {
  safeWrite(KEYS.chatHistory, messages.slice(-60));
}

export function loadSearchHistory(): SearchHistoryEntry[] {
  return safeRead<SearchHistoryEntry[]>(KEYS.searchHistory, []);
}

export function saveSearchHistory(entries: SearchHistoryEntry[]): void {
  safeWrite(KEYS.searchHistory, entries.slice(0, 15));
}

export const DEFAULT_PROFILE: LocalUserProfile = {
  displayName: 'Veenus Creator',
  email: 'creator@buildsmart.local',
  role: 'Creator',
  organization: 'BuildSmart AI Studio',
  bio: 'Designing AI-powered web experiences, interactive media, and 3D prototypes.',
  updatedAt: new Date().toISOString(),
};

export function loadUserProfile(): LocalUserProfile {
  return safeRead<LocalUserProfile>(KEYS.profile, DEFAULT_PROFILE);
}

export function saveUserProfile(profile: LocalUserProfile): void {
  safeWrite(KEYS.profile, profile);
}

export function loadMediaLog(): MediaWorkspaceItem[] {
  return safeRead<MediaWorkspaceItem[]>(KEYS.mediaLog, []);
}

export function appendMediaLog(item: MediaWorkspaceItem): MediaWorkspaceItem[] {
  const current = loadMediaLog();
  const next = [item, ...current].slice(0, 30);
  safeWrite(KEYS.mediaLog, next);
  void safeFetchJson('/api/db/media', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    timeoutMs: 6000,
    body: JSON.stringify({
      kind: item.kind,
      title: item.title,
      prompt: item.prompt,
      model: item.model,
    }),
  });
  return next;
}

export function clearMediaLog(): void {
  safeWrite(KEYS.mediaLog, []);
}

export function exportWorkspaceSnapshot(): Record<string, unknown> {
  return {
    exportedAt: new Date().toISOString(),
    app: 'BuildSmart AI',
    theme: loadThemeMode(),
    profile: loadUserProfile(),
    chatMessages: loadChatHistory(),
    searchHistory: loadSearchHistory(),
    mediaActivity: loadMediaLog(),
  };
}

export function clearAllWorkspaceData(): void {
  Object.values(KEYS).forEach((k) => {
    if (k !== KEYS.theme) {
      try {
        window.localStorage.removeItem(k);
      } catch {
        // ignore
      }
    }
  });
}

export interface ExportedHtmlVersion {
  id: string;
  timestamp: string;
  brandName: string;
  category: string;
  html: string;
  siteSnapshot: any;
}

export function loadExportedHtmlVersions(): ExportedHtmlVersion[] {
  return safeRead<ExportedHtmlVersion[]>(KEYS.exportedVersions, []);
}

export function saveExportedHtmlVersion(item: ExportedHtmlVersion): ExportedHtmlVersion[] {
  const current = loadExportedHtmlVersions();
  const next = [item, ...current.filter((v) => v.id !== item.id)].slice(0, 5);
  safeWrite(KEYS.exportedVersions, next);
  return next;
}

export function clearExportedHtmlVersions(): void {
  safeWrite(KEYS.exportedVersions, []);
}

