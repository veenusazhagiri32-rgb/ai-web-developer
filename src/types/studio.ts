export type AppView = 'builder' | 'dashboard' | 'module';

export type ThemeMode = 'dark' | 'light';

export type StudioModuleId =
  | 'chatbot'
  | 'search'
  | 'maps'
  | 'text-to-video'
  | 'image-to-video'
  | 'transcribe'
  | 'live-voice'
  | 'image-studio'
  | 'music'
  | 'auth-profile'
  | 'database'
  | 'threejs-studio'
  | 'cinematic-studio'
  | 'html-builder';

export interface CapabilitiesResponse {
  ok: boolean;
  freeTierOnly?: boolean;
  cloudBillingRequired?: boolean;
  aiConfigured: boolean;
  mapsConfigured: boolean;
  databaseReady?: boolean;
  authReady?: boolean;
  mapsEngine?: string;
  searchEngine?: string;
  storageEngine?: string;
  browserCreativeTools?: boolean;
  freeTierModels: {
    chat: string;
    search: string;
    mapsAgent: string;
    transcribe: string;
    liveTranscribe: string;
    liveVoice: string;
    tts: string;
  };
}

export interface StudioChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface SearchSource {
  title: string;
  uri: string;
}

export interface SearchHistoryEntry {
  id: string;
  query: string;
  mode: 'general' | 'news' | 'facts';
  answer: string;
  sources: SearchSource[];
  webSearchQueries: string[];
  createdAt: string;
}

export interface LocalUserProfile {
  id?: string;
  displayName: string;
  email: string;
  role: 'Creator' | 'Developer' | 'Founder' | 'Student';
  organization: string;
  bio: string;
  updatedAt: string;
}

export interface MediaWorkspaceItem {
  id: string;
  kind: 'image' | 'video' | 'music' | 'transcript';
  title: string;
  prompt: string;
  createdAt: string;
  model: string;
}

