import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  ExternalLink,
  Fuel,
  HardDriveDownload,
  Hospital,
  LocateFixed,
  Mic,
  MicOff,
  Minus,
  Moon,
  Navigation,
  ParkingCircle,
  Play,
  Plus,
  Search,
  Square,
  Star,
  Sun,
  Utensils,
  Volume2,
  VolumeX,
  WifiOff,
  X,
  Zap,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  AIProviderOption,
  AdminConfig,
  ComputedRoute,
  DisplayMode,
  GroundingLink,
  MapProviderOption,
  PlaceResult,
  RouteStep,
} from './types/navigation';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  buildOfflineFallbackRoute,
  findCachedRouteForDestination,
  getAllCachedPlaces,
  getOfflineRegionPacks,
  savePlacesToOfflineCache,
  saveRouteToOfflineCache,
  searchOfflinePlaces,
  toggleFavoritePlace,
} from './lib/offlineDb';
import {
  bearingDegrees,
  formatDistancePt,
  formatDurationPt,
  formatEtaTime,
  hasRouteCommandIntent,
  haversineMeters,
  parseOfflineVoiceIntent,
  speakPortuguese,
  stopSpeaking,
} from './lib/voiceEngine';
import { NavigationMap } from './components/NavigationMap';
import { DriverClusterHUD } from './components/DriverClusterHUD';
import { OfflineManagerModal } from './components/OfflineManagerModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ManeuverIcon } from './components/ManeuverIcon';

const DEFAULT_ADMIN_CONFIG: AdminConfig = {
  aiProvider: 'gemini',
  aiModel: 'gemini-4-hydrogen',
  autoFallbackToGemini: true,
  enableMapsGrounding: true,
  mapProvider: 'carto',
  routingEngine: 'osrm',
  defaultZoom: 15,
};

const FALLBACK_AI_PROVIDERS: AIProviderOption[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    vendor: 'Google',
    description: 'Integração nativa com Google Maps Grounding e comandos de voz em português.',
    models: ['gemini-4-hydrogen', 'gemini-4-neon'],
    supportsMapsGrounding: true,
    configured: true,
  },
  {
    id: 'grok',
    name: 'Grok (xAI)',
    vendor: 'xAI',
    description: 'Interpretação rápida de comandos e busca assistida via API xAI (XAI_API_KEY).',
    models: ['grok-3', 'grok-3-mini', 'grok-2'],
    supportsMapsGrounding: false,
    configured: false,
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    vendor: 'DeepSeek',
    description: 'Roteamento semântico de intenções e sugestões de destino (DEEPSEEK_API_KEY).',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    supportsMapsGrounding: false,
    configured: false,
  },
  {
    id: 'claude',
    name: 'Claude (Anthropic)',
    vendor: 'Anthropic',
    description: 'Compreensão natural de trajetos complexos em português (ANTHROPIC_API_KEY).',
    models: ['claude-sonnet-4-20250514', 'claude-3-5-haiku-20241022'],
    supportsMapsGrounding: false,
    configured: false,
  },
  {
    id: 'openai',
    name: 'OpenAI GPT',
    vendor: 'OpenAI',
    description: 'Classificação de voz e assistente de navegação (OPENAI_API_KEY).',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
    supportsMapsGrounding: false,
    configured: false,
  },
  {
    id: 'local-offline',
    name: 'Motor Local (Sem IA Externa)',
    vendor: 'VeloceNav',
    description: 'Usa apenas geocodificação local/OSM e parser determinístico de voz PT-BR.',
    models: ['pt-br-deterministico'],
    supportsMapsGrounding: false,
    configured: true,
  },
];

const FALLBACK_MAP_PROVIDERS: MapProviderOption[] = [
  {
    id: 'carto',
    name: 'CartoDB Automotivo',
    description: 'Visual limpo estilo cockpit Tesla (Dark Matter / Voyager) com cache offline.',
    supportsOfflineCache: true,
  },
  {
    id: 'osm',
    name: 'OpenStreetMap Clássico',
    description: 'Ruas detalhadas, comércios, bairros e numeração completa da comunidade OSM.',
    supportsOfflineCache: true,
  },
  {
    id: 'satellite',
    name: 'Satélite (Esri World Imagery)',
    description: 'Imagens aéreas de alta resolução para rodovias, áreas rurais e estacionamentos.',
    supportsOfflineCache: true,
  },
  {
    id: 'terrain',
    name: 'Topográfico / Relevo',
    description: 'Curvas de nível, altitudes e estradas de serra via OpenTopoMap.',
    supportsOfflineCache: true,
  },
  {
    id: 'offline-vector',
    name: 'Vetor Offline Puro',
    description: 'Grade vetorial automotiva sem consumo de rede móvel.',
    supportsOfflineCache: true,
  },
];

const DEFAULT_ORIGIN = { lat: -23.561414, lng: -46.655881, label: 'Av. Paulista, São Paulo' };

const QUICK_CATEGORIES = [
  { label: 'Postos', query: 'posto de gasolina próximo', icon: Fuel },
  { label: 'Recarga EV', query: 'carregador carro elétrico eletroposto', icon: Zap },
  { label: 'Restaurantes', query: 'restaurante aberto agora próximo', icon: Utensils },
  { label: 'Hospitais', query: 'hospital pronto socorro próximo', icon: Hospital },
  { label: 'Estacionamento', query: 'estacionamento próximo', icon: ParkingCircle },
];

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function App() {
  const physicalOnline = useOnlineStatus();
  const [forceOfflineMode, setForceOfflineMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('velocenav-force-offline') === 'true';
    } catch {
      return false;
    }
  });
  const isOnline = physicalOnline && !forceOfflineMode;
  const [hasSaoPauloPack, setHasSaoPauloPack] = useState<boolean>(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('velocenav-theme') !== 'light';
    } catch {
      return true;
    }
  });

  const [displayMode, setDisplayMode] = useState<DisplayMode>(() => {
    try {
      const saved = localStorage.getItem('velocenav-display') as DisplayMode | null;
      return saved || 'auto';
    } catch {
      return 'auto';
    }
  });

  const [isDesktopWidth, setIsDesktopWidth] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  // Vehicle & GPS State
  const [vehiclePos, setVehiclePos] = useState<{ lat: number; lng: number }>({
    lat: DEFAULT_ORIGIN.lat,
    lng: DEFAULT_ORIGIN.lng,
  });
  const [heading, setHeading] = useState<number>(0);
  const [speedKmh, setSpeedKmh] = useState<number>(0);
  const [followVehicle, setFollowVehicle] = useState<boolean>(true);
  const [headingUp, setHeadingUp] = useState<boolean>(true);
  const [recenterSignal, setRecenterSignal] = useState<number>(0);
  const [batteryPct, setBatteryPct] = useState<number | null>(null);

  // Search & Grounding State
  const [query, setQuery] = useState<string>('');
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [places, setPlaces] = useState<PlaceResult[]>([]);
  const [savedPlaces, setSavedPlaces] = useState<PlaceResult[]>([]);
  const [groundingSummary, setGroundingSummary] = useState<string>('');
  const [groundingLinks, setGroundingLinks] = useState<GroundingLink[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<PlaceResult | null>(null);
  const [showResultsDrawer, setShowResultsDrawer] = useState<boolean>(false);

  // Route & Turn-by-Turn Guidance State
  const [activeRoute, setActiveRoute] = useState<ComputedRoute | null>(null);
  const [isRouting, setIsRouting] = useState<boolean>(false);
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [motionSpeed, setMotionSpeed] = useState<1 | 2 | 4>(1);
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(0);
  const [simVertexIdx, setSimVertexIdx] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showStepsList, setShowStepsList] = useState<boolean>(false);

  const cycleMotionSpeed = useCallback(() => {
    setMotionSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1));
  }, []);

  // Voice Recognition State
  const [isListening, setIsListening] = useState<boolean>(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string>('');
  const [voiceBanner, setVoiceBanner] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceBannerTimerRef = useRef<number | null>(null);

  // Modals & Admin Config
  const [offlineModalOpen, setOfflineModalOpen] = useState<boolean>(false);
  const [adminModalOpen, setAdminModalOpen] = useState<boolean>(false);
  const [isSavingAdmin, setIsSavingAdmin] = useState<boolean>(false);
  const [adminConfig, setAdminConfig] = useState<AdminConfig>(() => {
    try {
      const saved = localStorage.getItem('velocenav-admin-config');
      return saved ? { ...DEFAULT_ADMIN_CONFIG, ...JSON.parse(saved) } : DEFAULT_ADMIN_CONFIG;
    } catch {
      return DEFAULT_ADMIN_CONFIG;
    }
  });
  const [aiProviders, setAiProviders] = useState<AIProviderOption[]>(FALLBACK_AI_PROVIDERS);
  const [mapProviders, setMapProviders] = useState<MapProviderOption[]>(FALLBACK_MAP_PROVIDERS);
  const [activeProviderLabel, setActiveProviderLabel] = useState<string>('');

  const announcedStepsRef = useRef<Set<string>>(new Set());

  // Sync Tailwind dark class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('velocenav-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem('velocenav-display', displayMode);
    } catch {
      // Ignore
    }
  }, [displayMode]);

  useEffect(() => {
    try {
      localStorage.setItem('velocenav-force-offline', String(forceOfflineMode));
    } catch {
      // Ignore
    }
  }, [forceOfflineMode]);

  useEffect(() => {
    const onResize = () => setIsDesktopWidth(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const refreshOfflineStatus = useCallback(async () => {
    const [allPlaces, packs] = await Promise.all([
      getAllCachedPlaces(),
      getOfflineRegionPacks(),
    ]);
    setSavedPlaces(allPlaces);
    setHasSaoPauloPack(
      packs.some((p) => p.id.startsWith('sp-') || p.name.toLowerCase().includes('são paulo'))
    );
  }, []);

  // Load initial offline cached places, region packs & server Admin Config
  useEffect(() => {
    void refreshOfflineStatus();
    if (isOnline && navigator.onLine) {
      fetch('/api/admin/config', { signal: AbortSignal.timeout(4000) })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.config) {
            setAdminConfig(data.config);
            try {
              localStorage.setItem('velocenav-admin-config', JSON.stringify(data.config));
            } catch {
              // Ignore
            }
          }
          if (Array.isArray(data?.aiProviders)) setAiProviders(data.aiProviders);
          if (Array.isArray(data?.mapProviders)) setMapProviders(data.mapProviders);
        })
        .catch(() => {});
    }
  }, [isOnline, refreshOfflineStatus]);

  const handleSaveAdminConfig = useCallback(async (next: AdminConfig) => {
    setIsSavingAdmin(true);
    setAdminConfig(next);
    try {
      localStorage.setItem('velocenav-admin-config', JSON.stringify(next));
    } catch {
      // Ignore
    }
    try {
      if (isOnline && navigator.onLine) {
        const res = await fetch('/api/admin/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(next),
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.config) setAdminConfig(data.config);
          if (Array.isArray(data?.aiProviders)) setAiProviders(data.aiProviders);
          if (Array.isArray(data?.mapProviders)) setMapProviders(data.mapProviders);
        }
      }
    } catch {
      // Saved locally in localStorage for offline usage
    } finally {
      setIsSavingAdmin(false);
    }
  }, [isOnline]);

  // Optional real device battery status
  useEffect(() => {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number; addEventListener: (e: string, cb: () => void) => void }>;
    };
    if (nav.getBattery) {
      nav
        .getBattery()
        .then((bat) => {
          setBatteryPct(Math.round(bat.level * 100));
          bat.addEventListener('levelchange', () => setBatteryPct(Math.round(bat.level * 100)));
        })
        .catch(() => {});
    }
  }, []);

  // Real browser geolocation watcher (paused when simulation drives the vehicle)
  useEffect(() => {
    if (isSimulating || !('geolocation' in navigator)) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        setVehiclePos({ lat: nextLat, lng: nextLng });
        if (typeof pos.coords.heading === 'number' && !Number.isNaN(pos.coords.heading)) {
          setHeading(pos.coords.heading);
        }
        if (typeof pos.coords.speed === 'number' && !Number.isNaN(pos.coords.speed)) {
          setSpeedKmh(Math.max(0, pos.coords.speed * 3.6));
        }
      },
      () => {
        // Fallback silently to default coordinates if user denies GPS
      },
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [isSimulating]);

  const showTeslaLayout =
    displayMode === 'tesla' || (displayMode === 'auto' && isDesktopWidth);

  const currentStep: RouteStep | null = useMemo(() => {
    if (!activeRoute || activeRoute.steps.length === 0) return null;
    return activeRoute.steps[Math.min(currentStepIdx, activeRoute.steps.length - 1)] || null;
  }, [activeRoute, currentStepIdx]);

  const distanceToNextStep = useMemo(() => {
    if (!activeRoute || !currentStep) return 0;
    const nextIdx = Math.min(currentStepIdx + 1, activeRoute.steps.length - 1);
    const targetStep = activeRoute.steps[nextIdx] || currentStep;
    return Math.round(haversineMeters(vehiclePos.lat, vehiclePos.lng, targetStep.lat, targetStep.lng));
  }, [activeRoute, currentStep, currentStepIdx, vehiclePos]);

  const remainingMetrics = useMemo(() => {
    if (!activeRoute) return { dist: 0, dur: 0 };
    if (!isSimulating || activeRoute.geometry.length < 2) {
      return { dist: activeRoute.distanceMeters, dur: activeRoute.durationSeconds };
    }
    const ratio = Math.max(0, 1 - simVertexIdx / Math.max(1, activeRoute.geometry.length - 1));
    return {
      dist: Math.round(activeRoute.distanceMeters * ratio),
      dur: Math.round(activeRoute.durationSeconds * ratio),
    };
  }, [activeRoute, isSimulating, simVertexIdx]);

  // Real-time GPS proximity step tracker (when navigating without simulation)
  useEffect(() => {
    if (!isNavigating || isSimulating || !activeRoute) return;
    const nextIdx = currentStepIdx + 1;
    if (nextIdx < activeRoute.steps.length) {
      const nextStep = activeRoute.steps[nextIdx];
      const dist = haversineMeters(vehiclePos.lat, vehiclePos.lng, nextStep.lat, nextStep.lng);
      if (dist <= 220 && !announcedStepsRef.current.has(`near-${nextIdx}`)) {
        announcedStepsRef.current.add(`near-${nextIdx}`);
        speakPortuguese(`Em ${formatDistancePt(dist)}, ${nextStep.instruction}`, isMuted);
      }
      if (dist <= 45) {
        setCurrentStepIdx(nextIdx);
        if (!announcedStepsRef.current.has(`now-${nextIdx}`)) {
          announcedStepsRef.current.add(`now-${nextIdx}`);
          speakPortuguese(nextStep.instruction, isMuted);
        }
      }
    }
  }, [vehiclePos, isNavigating, isSimulating, activeRoute, currentStepIdx, isMuted]);

  // Live Vehicle-in-Motion Driving Loop
  useEffect(() => {
    if (!isSimulating || !activeRoute || activeRoute.geometry.length < 2) return;

    const timer = window.setInterval(() => {
      setSimVertexIdx((prev) => {
        const geom = activeRoute.geometry;
        if (prev >= geom.length - 1) {
          setIsSimulating(false);
          setSpeedKmh(0);
          setCurrentStepIdx(Math.max(0, activeRoute.steps.length - 1));
          speakPortuguese(
            `Você chegou ao seu destino: ${activeRoute.destination.name}`,
            isMuted,
            true
          );
          return prev;
        }

        const baseStep = Math.max(1, Math.round(geom.length / 180));
        const stepAdvance = Math.max(1, baseStep * motionSpeed);
        const nextV = Math.min(geom.length - 1, prev + stepAdvance);
        const curPt = geom[prev];
        const nextPt = geom[nextV];

        const segBearing = bearingDegrees(curPt[0], curPt[1], nextPt[0], nextPt[1]);
        setHeading(segBearing);
        setVehiclePos({ lat: nextPt[0], lng: nextPt[1] });

        const cruiseBase = motionSpeed === 1 ? 52 : motionSpeed === 2 ? 78 : 104;
        const ramp = nextV < 4 ? (nextV + 1) / 4 : 1;
        setSpeedKmh(Math.round((cruiseBase + Math.sin(nextV * 0.35) * 9) * ramp));

        // Match closest upcoming step along route
        let matchedIdx = currentStepIdx;
        for (let i = currentStepIdx; i < activeRoute.steps.length; i++) {
          const st = activeRoute.steps[i];
          const d = haversineMeters(nextPt[0], nextPt[1], st.lat, st.lng);
          if (d < 85 && i > matchedIdx) {
            matchedIdx = i;
          }
        }
        if (matchedIdx !== currentStepIdx) {
          setCurrentStepIdx(matchedIdx);
          const stepObj = activeRoute.steps[matchedIdx];
          if (stepObj && !announcedStepsRef.current.has(`sim-${matchedIdx}`)) {
            announcedStepsRef.current.add(`sim-${matchedIdx}`);
            speakPortuguese(stepObj.instruction, isMuted);
          }
        } else if (currentStepIdx + 1 < activeRoute.steps.length) {
          const upcoming = activeRoute.steps[currentStepIdx + 1];
          const distUp = haversineMeters(nextPt[0], nextPt[1], upcoming.lat, upcoming.lng);
          if (distUp < 240 && !announcedStepsRef.current.has(`sim-pre-${currentStepIdx + 1}`)) {
            announcedStepsRef.current.add(`sim-pre-${currentStepIdx + 1}`);
            speakPortuguese(`Em ${formatDistancePt(distUp)}, ${upcoming.instruction}`, isMuted);
          }
        }

        return nextV;
      });
    }, 350);

    return () => window.clearInterval(timer);
  }, [isSimulating, activeRoute, currentStepIdx, isMuted, motionSpeed]);

  const computeRouteToPlace = useCallback(
    async (place: PlaceResult, autoStartNavigation = false, autoStartMotion = false) => {
      setSelectedPlace(place);
      setIsRouting(true);
      setSearchError(null);

      const origin = {
        lat: vehiclePos.lat,
        lng: vehiclePos.lng,
        label: 'Posição Atual',
      };

      try {
        let route: ComputedRoute | null = null;

        if (isOnline && navigator.onLine && adminConfig.routingEngine === 'osrm') {
          try {
            const res = await fetch('/api/route', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ origin, destination: { lat: place.lat, lng: place.lng } }),
              signal: AbortSignal.timeout(12000),
            });
            if (res.ok) {
              const data = (await res.json()) as {
                distanceMeters: number;
                durationSeconds: number;
                geometry: Array<[number, number]>;
                steps: RouteStep[];
              };
              if (data.geometry?.length >= 2) {
                route = {
                  id: `route-${place.id}-${Math.round(origin.lat * 100)}-${Math.round(origin.lng * 100)}`,
                  origin,
                  destination: place,
                  distanceMeters: data.distanceMeters,
                  durationSeconds: data.durationSeconds,
                  geometry: data.geometry,
                  steps: data.steps,
                  isOfflineGenerated: false,
                  cachedAt: Date.now(),
                };
                await saveRouteToOfflineCache(route);
              }
            }
          } catch {
            // Try direct browser fallback below before dropping to offline road graph
          }

          if (!route) {
            try {
              const valRes = await fetch('https://valhalla1.openstreetmap.de/route', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  locations: [
                    { lat: origin.lat, lon: origin.lng },
                    { lat: place.lat, lon: place.lng },
                  ],
                  costing: 'auto',
                  directions_options: { units: 'kilometers', language: 'pt-BR' },
                }),
                signal: AbortSignal.timeout(7000),
              });
              if (valRes.ok) {
                const vData = (await valRes.json()) as {
                  trip?: {
                    legs?: Array<{
                      shape?: string;
                      summary?: { length?: number; time?: number };
                      maneuvers?: Array<{
                        instruction?: string;
                        street_names?: string[];
                        length?: number;
                        time?: number;
                        begin_shape_index?: number;
                      }>;
                    }>;
                  };
                };
                const leg = vData.trip?.legs?.[0];
                if (leg?.shape) {
                  let idx = 0;
                  let vLat = 0;
                  let vLng = 0;
                  const geom: Array<[number, number]> = [];
                  while (idx < leg.shape.length) {
                    let b: number;
                    let shift = 0;
                    let resBits = 0;
                    do {
                      b = leg.shape.charCodeAt(idx++) - 63;
                      resBits |= (b & 0x1f) << shift;
                      shift += 5;
                    } while (b >= 0x20);
                    vLat += resBits & 1 ? ~(resBits >> 1) : resBits >> 1;
                    shift = 0;
                    resBits = 0;
                    do {
                      b = leg.shape.charCodeAt(idx++) - 63;
                      resBits |= (b & 0x1f) << shift;
                      shift += 5;
                    } while (b >= 0x20);
                    vLng += resBits & 1 ? ~(resBits >> 1) : resBits >> 1;
                    geom.push([vLat * 1e-6, vLng * 1e-6]);
                  }
                  if (geom.length >= 2) {
                    const steps: RouteStep[] = (leg.maneuvers || []).map((m, mIdx) => {
                      const sIdx = Math.min(geom.length - 1, Math.max(0, m.begin_shape_index || 0));
                      const pt = geom[sIdx] || geom[0];
                      return {
                        id: `val-cli-${mIdx}`,
                        instruction: (m.instruction || 'Siga pela via')
                          .replace(/^Turn\b/i, 'Vire')
                          .replace(/\btoward\b/gi, 'em direção a')
                          .replace(/\bonto\b/gi, 'para'),
                        maneuverKey: mIdx === 0 ? 'depart' : mIdx === (leg.maneuvers?.length || 1) - 1 ? 'arrive' : 'straight',
                        streetName: m.street_names?.[0] || '',
                        distanceMeters: Math.round((m.length || 0) * 1000),
                        durationSeconds: Math.round(m.time || 0),
                        lat: pt[0],
                        lng: pt[1],
                      };
                    });
                    route = {
                      id: `route-${place.id}-${Math.round(origin.lat * 100)}-${Math.round(origin.lng * 100)}`,
                      origin,
                      destination: place,
                      distanceMeters: Math.max(100, Math.round((leg.summary?.length || 0) * 1000)),
                      durationSeconds: Math.max(30, Math.round(leg.summary?.time || 0)),
                      geometry: geom,
                      steps,
                      isOfflineGenerated: false,
                      cachedAt: Date.now(),
                    };
                    await saveRouteToOfflineCache(route);
                  }
                }
              }
            } catch {
              // Fall back to offline curved road network below
            }
          }
        }

        if (!route) {
          const cached = await findCachedRouteForDestination(origin, place);
          route = cached || buildOfflineFallbackRoute(origin, place);
          if (!cached) {
            await saveRouteToOfflineCache(route);
          }
        }

        announcedStepsRef.current.clear();
        setActiveRoute(route);
        setCurrentStepIdx(0);
        setSimVertexIdx(0);
        setShowResultsDrawer(false);
        if (route.geometry.length >= 2) {
          const [p0, p1] = route.geometry;
          setHeading(bearingDegrees(p0[0], p0[1], p1[0], p1[1]));
        }

        if (autoStartNavigation) {
          setIsNavigating(true);
          setFollowVehicle(true);
          setHeadingUp(true);
          setRecenterSignal((s) => s + 1);
          if (autoStartMotion) {
            setIsSimulating(true);
          }
          const firstStep = route.steps[0]?.instruction || `Siga em direção a ${place.name}`;
          speakPortuguese(
            `Rota traçada para ${place.name}. ${formatDistancePt(route.distanceMeters)}, tempo estimado ${formatDurationPt(route.durationSeconds)}. ${firstStep}`,
            isMuted,
            true
          );
        }
      } catch (err) {
        const fallback = buildOfflineFallbackRoute(origin, place);
        setActiveRoute(fallback);
        setCurrentStepIdx(0);
        setSimVertexIdx(0);
        if (fallback.geometry.length >= 2) {
          const [p0, p1] = fallback.geometry;
          setHeading(bearingDegrees(p0[0], p0[1], p1[0], p1[1]));
        }
        if (autoStartNavigation) {
          setIsNavigating(true);
          setFollowVehicle(true);
          setHeadingUp(true);
          setRecenterSignal((s) => s + 1);
          if (autoStartMotion) {
            setIsSimulating(true);
          }
          speakPortuguese(
            `Modo offline. Rota traçada para ${place.name}. ${fallback.steps[0]?.instruction || ''}`,
            isMuted,
            true
          );
        }
        setSearchError(err instanceof Error ? err.message : 'Usando rota offline.');
      } finally {
        setIsRouting(false);
      }
    },
    [vehiclePos.lat, vehiclePos.lng, isOnline, isMuted, adminConfig.routingEngine]
  );

  const performSearch = useCallback(
    async (searchText: string, autoNavigateFirst = false) => {
      const clean = searchText.trim();
      if (!clean) return;

      setQuery(clean);
      setIsSearching(true);
      setSearchError(null);
      setShowResultsDrawer(true);

      try {
        if (isOnline && navigator.onLine && adminConfig.aiProvider !== 'local-offline') {
          const res = await fetch('/api/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              query: clean,
              lat: vehiclePos.lat,
              lng: vehiclePos.lng,
              aiProvider: adminConfig.aiProvider,
              aiModel: adminConfig.aiModel,
            }),
            signal: AbortSignal.timeout(8500),
          });
          const data = (await res.json()) as {
            places?: PlaceResult[];
            summary?: string;
            providerUsed?: string;
            warning?: string;
            groundingLinks?: GroundingLink[];
            error?: string;
          };

          if (!res.ok) {
            throw new Error(data.error || 'Erro ao pesquisar destino.');
          }

          const found = data.places || [];
          setPlaces(found);
          setGroundingSummary(data.summary || '');
          setGroundingLinks(data.groundingLinks || []);
          setActiveProviderLabel(data.providerUsed || adminConfig.aiProvider);
          if (data.warning) {
            setSearchError(data.warning);
          }

          if (found.length > 0) {
            await savePlacesToOfflineCache(found);
            getAllCachedPlaces().then(setSavedPlaces);
            if (autoNavigateFirst) {
              await computeRouteToPlace(found[0], true);
            } else {
              setSelectedPlace(found[0]);
            }
          } else {
            const offlineHits = await searchOfflinePlaces(clean, vehiclePos.lat, vehiclePos.lng);
            setPlaces(offlineHits);
            if (offlineHits[0]) {
              if (autoNavigateFirst) {
                await computeRouteToPlace(offlineHits[0], true);
              } else {
                setSelectedPlace(offlineHits[0]);
              }
            } else if (autoNavigateFirst) {
              setSearchError(`Nenhum destino encontrado para "${clean}".`);
              speakPortuguese(`Não encontrei o destino ${clean}.`, isMuted, true);
            }
          }
        } else {
          const offlineHits = await searchOfflinePlaces(clean, vehiclePos.lat, vehiclePos.lng);
          setPlaces(offlineHits);
          setGroundingLinks([]);
          setGroundingSummary(
            offlineHits.length > 0
              ? 'Resultados carregados da base local armazenada no dispositivo.'
              : 'Nenhum destino encontrado no cache offline para esse termo.'
          );
          if (offlineHits[0]) {
            if (autoNavigateFirst) {
              await computeRouteToPlace(offlineHits[0], true);
            } else {
              setSelectedPlace(offlineHits[0]);
            }
          } else if (autoNavigateFirst) {
            setSearchError(`Nenhum destino encontrado no cache offline para "${clean}".`);
            speakPortuguese(`Não encontrei o destino ${clean} no modo offline.`, isMuted, true);
          }
        }
      } catch (err) {
        const offlineHits = await searchOfflinePlaces(clean, vehiclePos.lat, vehiclePos.lng);
        setPlaces(offlineHits);
        setSearchError(err instanceof Error ? err.message : 'Falha na pesquisa online.');
        if (autoNavigateFirst) {
          if (offlineHits[0]) {
            await computeRouteToPlace(offlineHits[0], true);
          } else {
            speakPortuguese(`Não foi possível traçar a rota para ${clean}.`, isMuted, true);
          }
        }
      } finally {
        setIsSearching(false);
      }
    },
    [isOnline, vehiclePos.lat, vehiclePos.lng, computeRouteToPlace, adminConfig.aiProvider, adminConfig.aiModel, isMuted]
  );

  const handleStopRoute = useCallback(() => {
    setIsNavigating(false);
    setIsSimulating(false);
    setActiveRoute(null);
    setSpeedKmh(0);
    setCurrentStepIdx(0);
    setSimVertexIdx(0);
    stopSpeaking();
  }, []);

  const handleStartNavigation = useCallback(
    (withMotion = false) => {
      if (!activeRoute) return;
      announcedStepsRef.current.clear();
      setIsNavigating(true);
      setFollowVehicle(true);
      setHeadingUp(true);
      setRecenterSignal((s) => s + 1);
      if (withMotion) {
        if (activeRoute.geometry.length > 0) {
          const [startLat, startLng] = activeRoute.geometry[0];
          setVehiclePos({ lat: startLat, lng: startLng });
          if (activeRoute.geometry.length > 1) {
            const [nextLat, nextLng] = activeRoute.geometry[1];
            setHeading(bearingDegrees(startLat, startLng, nextLat, nextLng));
          }
        }
        setSimVertexIdx(0);
        setCurrentStepIdx(0);
        setIsSimulating(true);
      } else if (activeRoute.geometry.length >= 2) {
        const idx = Math.min(simVertexIdx, activeRoute.geometry.length - 2);
        const [p0, p1] = [activeRoute.geometry[idx], activeRoute.geometry[idx + 1]];
        setHeading(bearingDegrees(p0[0], p0[1], p1[0], p1[1]));
      }
      const first =
        activeRoute.steps[0]?.instruction || `Siga para ${activeRoute.destination.name}`;
      speakPortuguese(
        withMotion
          ? `Navegação iniciada com o veículo em movimento para ${activeRoute.destination.name}. ${first}`
          : `Navegação iniciada para ${activeRoute.destination.name}. ${first}`,
        isMuted,
        true
      );
    },
    [activeRoute, isMuted, simVertexIdx]
  );

  const handleCenterDirection = useCallback(() => {
    setFollowVehicle(true);
    setHeadingUp(true);
    if (activeRoute && activeRoute.geometry.length >= 2) {
      const idx = Math.min(simVertexIdx, activeRoute.geometry.length - 2);
      const p0 = activeRoute.geometry[idx];
      const p1 = activeRoute.geometry[idx + 1];
      setHeading(bearingDegrees(p0[0], p0[1], p1[0], p1[1]));
    }
    setRecenterSignal((s) => s + 1);
  }, [activeRoute, simVertexIdx]);

  const showVoiceBannerTimed = useCallback((message: string, durationMs = 5500) => {
    setVoiceBanner(message);
    if (voiceBannerTimerRef.current !== null) {
      window.clearTimeout(voiceBannerTimerRef.current);
    }
    voiceBannerTimerRef.current = window.setTimeout(() => {
      setVoiceBanner(null);
      voiceBannerTimerRef.current = null;
    }, durationMs);
  }, []);

  const executeVoiceTranscript = useCallback(
    async (spoken: string) => {
      const clean = spoken.trim();
      if (!clean) return;

      showVoiceBannerTimed(`"${clean}"`, 5500);

      let intent = parseOfflineVoiceIntent(clean);

      if (isOnline && navigator.onLine && adminConfig.aiProvider !== 'local-offline') {
        try {
          const res = await fetch('/api/voice-intent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              transcript: clean,
              hasActiveRoute: !!activeRoute,
              aiProvider: adminConfig.aiProvider,
              aiModel: adminConfig.aiModel,
            }),
            signal: AbortSignal.timeout(4500),
          });
          if (res.ok) {
            const remoteIntent = await res.json();
            if (remoteIntent && remoteIntent.action) {
              intent = remoteIntent;
            }
          }
        } catch {
          // Use local Portuguese intent parser seamlessly
        }
      }

      const shouldNavigate =
        intent.action === 'navigate' ||
        (intent.action === 'search' && hasRouteCommandIntent(clean));
      const effectiveAction = shouldNavigate ? 'navigate' : intent.action;

      switch (effectiveAction) {
        case 'stop_route':
          handleStopRoute();
          speakPortuguese(intent.spokenReply || 'Rota cancelada.', isMuted, true);
          break;
        case 'mute':
          setIsMuted(true);
          stopSpeaking();
          break;
        case 'unmute':
          setIsMuted(false);
          speakPortuguese(intent.spokenReply || 'Voz ativada.', false, true);
          break;
        case 'dark_mode':
          setIsDark(true);
          speakPortuguese('Modo noturno ativado.', isMuted, true);
          break;
        case 'light_mode':
          setIsDark(false);
          speakPortuguese('Modo claro ativado.', isMuted, true);
          break;
        case 'recenter':
          handleCenterDirection();
          speakPortuguese('Centralizando e posicionando a direção.', isMuted, true);
          break;
        case 'next_turn':
          if (currentStep) {
            speakPortuguese(
              `Em ${formatDistancePt(distanceToNextStep)}, ${currentStep.instruction}`,
              isMuted,
              true
            );
          } else {
            speakPortuguese('Nenhuma rota ativa no momento.', isMuted, true);
          }
          break;
        case 'start_moving':
        case 'simulate':
          if (activeRoute) {
            handleStartNavigation(true);
          } else if (selectedPlace) {
            await computeRouteToPlace(selectedPlace, true, true);
          } else {
            speakPortuguese('Trace uma rota antes de iniciar em movimento.', isMuted, true);
          }
          break;
        case 'start_route':
          if (activeRoute) {
            handleStartNavigation(false);
          } else if (selectedPlace) {
            await computeRouteToPlace(selectedPlace, true);
          } else {
            speakPortuguese('Diga o destino desejado.', isMuted, true);
          }
          break;
        case 'navigate':
        case 'search':
        default: {
          const rawTarget = (intent.destinationQuery || clean).trim();
          const target = hasRouteCommandIntent(rawTarget)
            ? parseOfflineVoiceIntent(rawTarget).destinationQuery
            : rawTarget;

          if (effectiveAction === 'navigate') {
            showVoiceBannerTimed(`Traçando rota para "${target}"...`, 6000);
            await performSearch(target, true);
          } else {
            speakPortuguese(intent.spokenReply || `Buscando ${target}.`, isMuted, true);
            await performSearch(target, false);
          }
          break;
        }
      }
    },
    [
      isOnline,
      activeRoute,
      selectedPlace,
      currentStep,
      distanceToNextStep,
      isMuted,
      handleStopRoute,
      handleStartNavigation,
      handleCenterDirection,
      computeRouteToPlace,
      performSearch,
      showVoiceBannerTimed,
      adminConfig.aiProvider,
      adminConfig.aiModel,
    ]
  );

  const toggleVoiceListener = () => {
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      const msg =
        'Reconhecimento de voz indisponível neste navegador. Digite "ir para [destino]" na busca acima.';
      setSearchError(msg);
      showVoiceBannerTimed(msg, 7000);
      return;
    }

    stopSpeaking();
    setSearchError(null);

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'pt-BR';
      recognition.continuous = false;
      recognition.interimResults = true;
      setVoiceTranscript('');
      setVoiceBanner(null);
      setIsListening(true);

      let latestSpoken = '';
      let handled = false;

      recognition.onresult = (ev) => {
        let finalText = '';
        let interimText = '';
        for (let i = 0; i < ev.results.length; i++) {
          const r = ev.results[i];
          const part = r[0]?.transcript || '';
          if (r.isFinal) {
            finalText += part + ' ';
          } else {
            interimText += part + ' ';
          }
        }
        const combined = (finalText + interimText).trim();
        latestSpoken = combined;
        setVoiceTranscript(combined);

        if (finalText.trim() && !handled) {
          handled = true;
          setIsListening(false);
          try {
            recognition.stop();
          } catch {
            // Ignore
          }
          void executeVoiceTranscript(combined);
        }
      };

      recognition.onerror = (ev) => {
        setIsListening(false);
        const code = ev?.error || '';
        if (code === 'aborted' && handled) return;
        let msg = 'Não foi possível capturar o comando de voz.';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          msg = 'Permissão de microfone bloqueada. Libere o microfone ou digite "ir para ..." na busca.';
        } else if (code === 'no-speech') {
          msg = 'Nenhuma fala detectada. Toque em Voz e fale o destino desejado.';
        } else if (code === 'audio-capture') {
          msg = 'Nenhum microfone encontrado neste dispositivo.';
        } else if (code === 'network') {
          msg = 'Serviço de reconhecimento de voz indisponível. Digite "ir para ..." na busca.';
        }
        setSearchError(msg);
        showVoiceBannerTimed(msg, 7000);
      };

      recognition.onend = () => {
        setIsListening(false);
        const text = latestSpoken.trim();
        if (!handled && text) {
          handled = true;
          void executeVoiceTranscript(text);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      const msg = 'Não foi possível acessar o microfone. Verifique as permissões ou digite "ir para ...".';
      setSearchError(msg);
      showVoiceBannerTimed(msg, 7000);
    }
  };

  const handleToggleFavorite = async (place: PlaceResult, slot?: 'home' | 'work' | 'star') => {
    const updated = await toggleFavoritePlace(place, slot);
    setPlaces((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (selectedPlace?.id === updated.id) setSelectedPlace(updated);
    getAllCachedPlaces().then(setSavedPlaces);
  };

  const triggerMapZoom = (dir: 'in' | 'out') => {
    const el = document.getElementById('velocenav-map-root');
    if (el) {
      el.dispatchEvent(new CustomEvent(dir === 'in' ? 'velocenav-zoom-in' : 'velocenav-zoom-out'));
    }
  };

  return (
    <div className="h-[100dvh] w-full flex overflow-hidden bg-[#F4F6F9] dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100">
      {/* Left Tesla Multimedia Instrument Cluster (Visible on Widescreen / Multimídia mode) */}
      {showTeslaLayout && (
        <div className="w-[340px] xl:w-[375px] h-full shrink-0 z-20">
          <DriverClusterHUD
            speedKmh={speedKmh}
            isNavigating={isNavigating}
            isSimulating={isSimulating}
            activeRoute={activeRoute}
            currentStep={currentStep}
            distanceToNextStep={distanceToNextStep}
            remainingDistanceMeters={remainingMetrics.dist}
            remainingDurationSeconds={remainingMetrics.dur}
            isOnline={isOnline}
            isMuted={isMuted}
            isDark={isDark}
            batteryPct={batteryPct}
            savedPlaces={savedPlaces}
            motionSpeed={motionSpeed}
            onCycleMotionSpeed={cycleMotionSpeed}
            onToggleMute={() => {
              setIsMuted((m) => {
                if (!m) stopSpeaking();
                return !m;
              });
            }}
            onToggleTheme={() => setIsDark((d) => !d)}
            onToggleSimulate={() => {
              if (!activeRoute) return;
              if (!isNavigating) {
                handleStartNavigation(true);
                return;
              }
              setIsSimulating((s) => !s);
              setFollowVehicle(true);
            }}
            onStartNavigation={() => handleStartNavigation(false)}
            onStopRoute={handleStopRoute}
            onSelectSavedPlace={(p) => computeRouteToPlace(p, false)}
            onOpenOfflineManager={() => setOfflineModalOpen(true)}
            onOpenAdminPanel={() => setAdminModalOpen(true)}
          />
        </div>
      )}

      {/* Main Interactive Map & HUD Stage */}
      <main className="relative flex-1 h-full overflow-hidden">
        <NavigationMap
          vehiclePos={vehiclePos}
          heading={heading}
          isDark={isDark}
          isOnline={isOnline}
          mapProvider={adminConfig.mapProvider}
          defaultZoom={adminConfig.defaultZoom}
          followVehicle={followVehicle}
          headingUp={headingUp}
          onUserPan={() => setFollowVehicle(false)}
          places={places}
          selectedPlace={selectedPlace}
          onSelectPlace={(p) => {
            setSelectedPlace(p);
            setShowResultsDrawer(false);
          }}
          activeRoute={activeRoute}
          isNavigating={isNavigating}
          recenterSignal={recenterSignal}
        />

        {/* Top Floating Bar: Search + Voice + Quick Actions (Tesla & Mobile Responsive) */}
        <div className="absolute top-3 left-3 right-3 z-20 flex flex-col gap-2 pointer-events-none">
          <div className="flex items-center justify-between gap-2.5">
            {/* Search & Voice Input Container */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = query.trim();
                if (!trimmed) return;
                if (hasRouteCommandIntent(trimmed)) {
                  void executeVoiceTranscript(trimmed);
                } else {
                  void performSearch(trimmed, false);
                }
              }}
              className="pointer-events-auto flex-1 max-w-xl flex items-center gap-1.5 h-12 px-2.5 rounded-2xl bg-white/95 dark:bg-[#131926]/95 backdrop-blur-md border border-slate-200 dark:border-white/[0.1] shadow-lg"
            >
              <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => {
                  if (places.length > 0 || savedPlaces.length > 0) {
                    setShowResultsDrawer(true);
                  }
                }}
                placeholder="Para onde vamos? Pesquise ou fale..."
                className="flex-1 min-w-0 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setPlaces([]);
                    setShowResultsDrawer(false);
                  }}
                  aria-label="Limpar pesquisa"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={toggleVoiceListener}
                aria-label={isListening ? 'Parar comando de voz' : 'Ativar comando de voz'}
                className={`h-9 px-3 rounded-xl flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isListening
                    ? 'bg-rose-500 text-white'
                    : 'bg-[#2F80FF] hover:bg-blue-500 text-white'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span className="hidden sm:inline">{isListening ? 'Ouvindo...' : 'Voz'}</span>
              </button>
            </form>

            {/* Right Top Controls: PWA Install, Connectivity Badge, Offline Map Trigger, Mobile triggers */}
            <div className="pointer-events-auto flex items-center gap-2 shrink-0">
              {!isOnline && (
                <button
                  type="button"
                  onClick={() => setOfflineModalOpen(true)}
                  className="h-11 px-3 rounded-xl bg-amber-500 text-slate-950 text-xs font-semibold flex items-center gap-1.5 shadow-md whitespace-nowrap"
                >
                  <WifiOff className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {forceOfflineMode ? '100% Offline' : 'Modo Offline'}
                  </span>
                </button>
              )}

              {showTeslaLayout && !hasSaoPauloPack && (
                <button
                  type="button"
                  onClick={() => setOfflineModalOpen(true)}
                  className="h-11 px-3.5 rounded-xl bg-white/95 dark:bg-[#131926]/95 backdrop-blur-md border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-[#1E2738] flex items-center gap-2 shadow-md whitespace-nowrap"
                >
                  <HardDriveDownload className="w-4 h-4 text-emerald-500" />
                  <span>Baixar Mapa SP</span>
                </button>
              )}

              <PWAInstallButton />

              {!showTeslaLayout && (
                <>
                  <button
                    type="button"
                    onClick={() => setAdminModalOpen(true)}
                    aria-label="Abrir painel administrativo"
                    className="w-11 h-11 rounded-xl bg-white/95 dark:bg-[#131926]/95 backdrop-blur-md border border-slate-200 dark:border-white/10 flex items-center justify-center shadow-md"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-[#2F80FF]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOfflineModalOpen(true)}
                    aria-label="Mapas offline de São Paulo e exibição"
                    className="relative w-11 h-11 rounded-xl bg-white/95 dark:bg-[#131926]/95 backdrop-blur-md border border-slate-200 dark:border-white/10 flex items-center justify-center shadow-md"
                  >
                    <HardDriveDownload className="w-4 h-4 text-emerald-500" />
                    {!hasSaoPauloPack && (
                      <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#2F80FF]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsDark((d) => !d)}
                    aria-label="Alternar tema"
                    className="w-11 h-11 rounded-xl bg-white/95 dark:bg-[#131926]/95 backdrop-blur-md border border-slate-200 dark:border-white/10 flex items-center justify-center shadow-md"
                  >
                    {isDark ? (
                      <Sun className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Moon className="w-4 h-4 text-slate-700" />
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Quick Category Buttons (shown when not actively driving & drawer closed) */}
          {!isNavigating && !showResultsDrawer && !selectedPlace && (
            <div className="pointer-events-auto flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar max-w-2xl">
              {QUICK_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.label}
                    type="button"
                    onClick={() => performSearch(cat.query, false)}
                    className="h-10 px-3.5 rounded-xl bg-white/92 dark:bg-[#131926]/92 backdrop-blur-md border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1C2538] flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#2F80FF]" />
                    {cat.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Voice Live Listening Toast */}
          {(isListening || voiceBanner) && (
            <div className="pointer-events-auto max-w-md rounded-2xl bg-slate-900/95 dark:bg-[#161E2E]/95 text-white border border-white/15 px-4 py-3 shadow-xl flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#2F80FF]/20 text-[#2F80FF] flex items-center justify-center shrink-0">
                <Mic className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-slate-400">
                  {isListening
                    ? 'Fale seu comando (ex: "Traçar rota para Ibirapuera")'
                    : 'Comando de voz'}
                </div>
                <div className="text-sm font-medium break-words">
                  {voiceTranscript || voiceBanner || 'Ouvindo áudio em português...'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (isListening && recognitionRef.current) {
                    try {
                      recognitionRef.current.stop();
                    } catch {
                      // Ignore
                    }
                  }
                  setIsListening(false);
                  setVoiceBanner(null);
                }}
                aria-label="Fechar aviso de voz"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Visible Warning/Error Toast when results drawer is closed */}
          {searchError && !showResultsDrawer && !isListening && !voiceBanner && (
            <div className="pointer-events-auto max-w-md rounded-2xl bg-amber-950/95 text-amber-100 border border-amber-400/30 px-4 py-2.5 shadow-xl flex items-center gap-2.5 text-xs">
              <span className="flex-1 leading-relaxed">{searchError}</span>
              <button
                type="button"
                onClick={() => setSearchError(null)}
                aria-label="Fechar aviso"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-amber-300 hover:text-white shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Mobile Active Maneuver Top Banner (Compact to stay well within 15% cap) */}
          {!showTeslaLayout && isNavigating && currentStep && (
            <div className="pointer-events-auto rounded-2xl bg-emerald-600 text-white px-4 py-3 shadow-xl flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <ManeuverIcon maneuverKey={currentStep.maneuverKey} className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-mono-tabular text-lg font-bold leading-none">
                  {formatDistancePt(distanceToNextStep)}
                </div>
                <div className="text-xs font-medium text-white/95 truncate mt-0.5">
                  {currentStep.instruction}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'Ativar voz' : 'Silenciar voz'}
                className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          )}
        </div>

        {/* Search Results & Google Maps Grounding Dropdown Panel */}
        {showResultsDrawer && (
          <div className="absolute top-[72px] left-3 right-3 sm:right-auto sm:w-[440px] max-h-[65dvh] z-30 rounded-3xl bg-white/98 dark:bg-[#131926]/98 backdrop-blur-xl border border-slate-200 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {isSearching
                  ? 'Consultando mapas e rotas...'
                  : places.length > 0
                    ? `${places.length} destinos encontrados${activeProviderLabel ? ` · ${activeProviderLabel}` : ''}`
                    : 'Locais salvos e offline'}
              </span>
              <button
                type="button"
                onClick={() => setShowResultsDrawer(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.06]">
              {searchError && (
                <div className="px-4 py-2.5 text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10">
                  {searchError}
                </div>
              )}

              {(places.length > 0 ? places : savedPlaces.slice(0, 6)).map((place) => {
                const dist = haversineMeters(vehiclePos.lat, vehiclePos.lng, place.lat, place.lng);
                return (
                  <div
                    key={place.id}
                    className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-white/[0.04] flex items-center gap-3 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => computeRouteToPlace(place, false)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {place.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {place.address} · <span className="font-mono-tabular">{formatDistancePt(dist)}</span>
                      </div>
                      {place.reviewSnippet && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 italic truncate mt-1">
                          "{place.reviewSnippet}"
                        </div>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(place)}
                      aria-label="Favoritar local"
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-amber-500 shrink-0"
                    >
                      <Star
                        className={`w-4 h-4 ${place.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => computeRouteToPlace(place, true)}
                      aria-label={`Ir para ${place.name}`}
                      className="h-10 px-3 rounded-xl bg-[#2F80FF] hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1 shrink-0"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Ir</span>
                    </button>
                  </div>
                );
              })}

              {/* Google Maps Grounding Source Links (Required by Grounding Spec) */}
              {groundingLinks.length > 0 && (
                <div className="p-4 bg-slate-50/80 dark:bg-[#0E131D] space-y-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Fontes verificadas no Google Maps
                  </div>
                  {groundingSummary && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                      {groundingSummary}
                    </p>
                  )}
                  <div className="flex flex-col gap-1.5 pt-1">
                    {groundingLinks.slice(0, 4).map((link, idx) => (
                      <a
                        key={`${link.uri}-${idx}`}
                        href={link.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-[#2F80FF] hover:underline flex items-center gap-1.5 truncate"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{link.title}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Right Floating Map Controls */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => triggerMapZoom('in')}
            aria-label="Aproximar mapa"
            className="w-11 h-11 rounded-xl bg-white/95 dark:bg-[#131926]/95 backdrop-blur-md border border-slate-200 dark:border-white/10 shadow-md flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E2738]"
          >
            <Plus className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => triggerMapZoom('out')}
            aria-label="Afastar mapa"
            className="w-11 h-11 rounded-xl bg-white/95 dark:bg-[#131926]/95 backdrop-blur-md border border-slate-200 dark:border-white/10 shadow-md flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E2738]"
          >
            <Minus className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleCenterDirection}
            aria-label="Centralizar e posicionar direção do veículo"
            className={`h-11 px-3 rounded-xl backdrop-blur-md border shadow-md flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              followVehicle && headingUp
                ? 'bg-[#2F80FF] border-[#2F80FF] text-white'
                : 'bg-white/95 dark:bg-[#131926]/95 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E2738]'
            }`}
          >
            <LocateFixed className="w-4 h-4 shrink-0" />
            <span>Centralizar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setHeadingUp((prev) => {
                const next = !prev;
                if (next) {
                  setFollowVehicle(true);
                  if (activeRoute && activeRoute.geometry.length >= 2) {
                    const idx = Math.min(simVertexIdx, activeRoute.geometry.length - 2);
                    const p0 = activeRoute.geometry[idx];
                    const p1 = activeRoute.geometry[idx + 1];
                    setHeading(bearingDegrees(p0[0], p0[1], p1[0], p1[1]));
                  }
                  setRecenterSignal((s) => s + 1);
                }
                return next;
              });
            }}
            aria-label={headingUp ? 'Orientação na direção do veículo' : 'Orientação fixa para o Norte'}
            className={`h-11 px-3 rounded-xl backdrop-blur-md border shadow-md flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              headingUp
                ? 'bg-emerald-600/95 border-emerald-500 text-white'
                : 'bg-white/95 dark:bg-[#131926]/95 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E2738]'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>{headingUp ? 'Direção ↑' : 'Norte ↑'}</span>
          </button>
        </div>

        {/* Bottom Route Preview / Selected Place / Mobile Compact Navigation Bar */}
        {(selectedPlace || activeRoute) && !showResultsDrawer && (
          <div
            className={`absolute bottom-3 left-3 right-3 z-20 ${
              showTeslaLayout ? 'sm:max-w-md' : ''
            }`}
          >
            {/* Mobile Compact Active Navigation Dock */}
            {!showTeslaLayout && isNavigating && activeRoute ? (
              <div className="rounded-2xl bg-white/95 dark:bg-[#131926]/95 backdrop-blur-xl border border-slate-200 dark:border-white/10 px-4 py-2.5 shadow-2xl flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-base font-bold text-emerald-600 dark:text-emerald-400">
                      {formatEtaTime(remainingMetrics.dur)}
                    </span>
                    <span className="text-slate-400" aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {formatDistancePt(remainingMetrics.dist)}
                    </span>
                    <span className="text-slate-400" aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                      {Math.round(speedKmh)} km/h
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {activeRoute.destination.name}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsSimulating((s) => !s)}
                    aria-label={isSimulating ? 'Pausar movimento' : 'Mover veículo na rota'}
                    className={`h-11 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                      isSimulating
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {isSimulating ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isSimulating ? 'Pausar' : 'Mover'}</span>
                  </button>
                  {isSimulating && (
                    <button
                      type="button"
                      onClick={cycleMotionSpeed}
                      aria-label="Alterar velocidade do movimento"
                      className="h-11 px-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-mono-tabular text-xs font-bold whitespace-nowrap"
                    >
                      {motionSpeed}x
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleStopRoute}
                    aria-label="Encerrar rota"
                    className="w-11 h-11 rounded-xl border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-700 dark:text-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              /* Destination Card & Route Preview Sheet */
              selectedPlace &&
              !isNavigating && (
                <div className="rounded-3xl bg-white/95 dark:bg-[#131926]/95 backdrop-blur-xl border border-slate-200 dark:border-white/10 p-4 shadow-2xl space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                        {selectedPlace.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {selectedPlace.address}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300 mt-1.5 font-mono-tabular">
                        {activeRoute ? (
                          <>
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              {formatDurationPt(activeRoute.durationSeconds)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDistancePt(activeRoute.distanceMeters)}</span>
                            <span aria-hidden="true">·</span>
                            <span>Chegada {formatEtaTime(activeRoute.durationSeconds)}</span>
                          </>
                        ) : (
                          <span>
                            {formatDistancePt(
                              haversineMeters(
                                vehiclePos.lat,
                                vehiclePos.lng,
                                selectedPlace.lat,
                                selectedPlace.lng
                              )
                            )}{' '}
                            em linha reta
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(selectedPlace)}
                        aria-label="Salvar nos favoritos"
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-amber-500"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            selectedPlace.isFavorite ? 'fill-amber-400 text-amber-400' : ''
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPlace(null);
                          setActiveRoute(null);
                        }}
                        aria-label="Fechar destino"
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {selectedPlace.mapsUri && (
                    <a
                      href={selectedPlace.mapsUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F80FF] hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Ver detalhes no Google Maps</span>
                    </a>
                  )}

                  {/* Collapsible Step-by-Step Preview */}
                  {activeRoute && activeRoute.steps.length > 0 && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowStepsList((s) => !s)}
                        className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1 hover:underline"
                      >
                        {showStepsList ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronUp className="w-3.5 h-3.5" />
                        )}
                        <span>Ver {activeRoute.steps.length} etapas do trajeto</span>
                      </button>

                      {showStepsList && (
                        <div className="mt-2 max-h-36 overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.06] rounded-xl bg-slate-50 dark:bg-[#0B0E14] px-3">
                          {activeRoute.steps.map((st) => (
                            <div key={st.id} className="py-2 flex items-center gap-2.5 text-xs">
                              <ManeuverIcon
                                maneuverKey={st.maneuverKey}
                                className="w-4 h-4 text-[#2F80FF] shrink-0"
                              />
                              <span className="flex-1 text-slate-800 dark:text-slate-200">
                                {st.instruction}
                              </span>
                              <span className="font-mono-tabular text-slate-500 shrink-0">
                                {formatDistancePt(st.distanceMeters)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    {activeRoute ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStartNavigation(false)}
                          className="flex-1 h-12 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                        >
                          <Navigation className="w-4 h-4 shrink-0" />
                          <span>Iniciar Navegação</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartNavigation(true)}
                          className="h-12 px-3.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Play className="w-4 h-4 shrink-0" />
                          <span>Em Movimento</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={isRouting}
                        onClick={() => computeRouteToPlace(selectedPlace, false)}
                        className="flex-1 h-12 rounded-xl bg-[#2F80FF] hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <Navigation className="w-4 h-4" />
                        <span>{isRouting ? 'Traçando rota...' : 'Traçar Rota'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </main>

      <OfflineManagerModal
        open={offlineModalOpen}
        onClose={() => setOfflineModalOpen(false)}
        currentPos={vehiclePos}
        isDark={isDark}
        isOnline={isOnline}
        hasPhysicalNetwork={physicalOnline}
        forceOfflineMode={forceOfflineMode}
        onToggleForceOffline={setForceOfflineMode}
        mapProvider={adminConfig.mapProvider}
        displayMode={displayMode}
        onChangeDisplayMode={setDisplayMode}
        onOfflineDataUpdated={() => {
          void refreshOfflineStatus();
        }}
      />

      <AdminPanelModal
        open={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        config={adminConfig}
        aiProviders={aiProviders}
        mapProviders={mapProviders}
        isOnline={isOnline}
        isSaving={isSavingAdmin}
        onSaveConfig={handleSaveAdminConfig}
      />
    </div>
  );
}
