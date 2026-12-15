export interface GroundingLink {
  title: string;
  uri: string;
  placeId?: string;
  reviewSnippets: string[];
}

export interface PlaceResult {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  category: string;
  mapsUri?: string;
  reviewSnippet?: string;
  source?: string;
  isFavorite?: boolean;
  favoriteSlot?: 'home' | 'work' | 'star';
  savedAt?: number;
}

export interface RouteStep {
  id: string;
  instruction: string;
  maneuverKey: string;
  streetName: string;
  distanceMeters: number;
  durationSeconds: number;
  lat: number;
  lng: number;
}

export interface ComputedRoute {
  id: string;
  origin: { lat: number; lng: number; label: string };
  destination: PlaceResult;
  distanceMeters: number;
  durationSeconds: number;
  geometry: Array<[number, number]>;
  steps: RouteStep[];
  isOfflineGenerated?: boolean;
  cachedAt: number;
}

export interface OfflineRegionPack {
  id: string;
  name: string;
  subtitle?: string;
  lat: number;
  lng: number;
  radiusKm: number;
  tileCount: number;
  sizeBytes?: number;
  downloadedAt: number;
  includesBothThemes?: boolean;
  mapProvider?: string;
}

export type VoiceAction =
  | 'navigate'
  | 'search'
  | 'start_route'
  | 'start_moving'
  | 'stop_route'
  | 'mute'
  | 'unmute'
  | 'dark_mode'
  | 'light_mode'
  | 'recenter'
  | 'next_turn'
  | 'simulate'
  | 'unknown';

export interface VoiceIntentResult {
  action: VoiceAction;
  destinationQuery: string;
  spokenReply: string;
  providerUsed?: string;
}

export type DisplayMode = 'auto' | 'tesla' | 'mobile';

export type AIProviderId = 'gemini' | 'grok' | 'deepseek' | 'claude' | 'openai' | 'local-offline';

export type MapProviderId = 'carto' | 'osm' | 'satellite' | 'terrain' | 'offline-vector';

export type RoutingEngineId = 'osrm' | 'offline-corridor';

export interface AIProviderOption {
  id: AIProviderId;
  name: string;
  vendor: string;
  description: string;
  models: string[];
  supportsMapsGrounding: boolean;
  configured: boolean;
}

export interface MapProviderOption {
  id: MapProviderId;
  name: string;
  description: string;
  supportsOfflineCache: boolean;
}

export interface AdminConfig {
  aiProvider: AIProviderId;
  aiModel: string;
  autoFallbackToGemini: boolean;
  enableMapsGrounding: boolean;
  mapProvider: MapProviderId;
  routingEngine: RoutingEngineId;
  defaultZoom: number;
}
