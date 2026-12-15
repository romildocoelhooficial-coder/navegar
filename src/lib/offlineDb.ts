import type { ComputedRoute, OfflineRegionPack, PlaceResult, RouteStep } from '../types/navigation';
import { bearingDegrees, haversineMeters } from './voiceEngine';
import { buildSaoPauloGraphRoute, SEED_OFFLINE_PLACES } from './spOfflineData';

export { SEED_OFFLINE_PLACES };

const DB_NAME = 'velocenav-offline-db';
const DB_VERSION = 2;

export interface OfflineBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

export interface OfflineRegionHub {
  lat: number;
  lng: number;
  zooms: Array<{ z: number; radius: number }>;
}

export interface OfflineRegionPreset {
  id: string;
  name: string;
  subtitle: string;
  lat: number;
  lng: number;
  radiusKm: number;
  featured?: boolean;
  bounds: OfflineBounds;
  zooms: number[];
  coreBounds?: OfflineBounds;
  coreZoom?: number;
  hubPoints?: OfflineRegionHub[];
}

export const OFFLINE_REGION_PRESETS: OfflineRegionPreset[] = [
  {
    id: 'sp-estado',
    name: 'Estado de São Paulo — Completo',
    subtitle: 'Todo o Estado (Z7–Z10) + detalhes de Capital, Litoral, Campinas, Ribeirão Preto, Sorocaba, SJC, Bauru e Interior (Z11–Z12)',
    lat: -22.5,
    lng: -48.5,
    radiusKm: 450,
    featured: true,
    bounds: {
      minLat: -25.25,
      maxLat: -19.8,
      minLng: -53.1,
      maxLng: -44.2,
    },
    zooms: [7, 8, 9, 10],
    coreBounds: {
      minLat: -23.72,
      maxLat: -23.42,
      minLng: -46.84,
      maxLng: -46.44,
    },
    coreZoom: 12,
    hubPoints: [
      { lat: -22.9056, lng: -47.0608, zooms: [{ z: 11, radius: 1 }, { z: 12, radius: 1 }] }, // Campinas
      { lat: -23.9679, lng: -46.3322, zooms: [{ z: 11, radius: 1 }, { z: 12, radius: 1 }] }, // Santos / Litoral Sul
      { lat: -23.1994, lng: -45.8869, zooms: [{ z: 11, radius: 1 }, { z: 12, radius: 1 }] }, // São José dos Campos
      { lat: -21.1775, lng: -47.8103, zooms: [{ z: 11, radius: 1 }, { z: 12, radius: 1 }] }, // Ribeirão Preto
      { lat: -23.5017, lng: -47.4581, zooms: [{ z: 11, radius: 1 }, { z: 12, radius: 1 }] }, // Sorocaba
      { lat: -20.8197, lng: -49.3794, zooms: [{ z: 11, radius: 1 }, { z: 12, radius: 1 }] }, // São José do Rio Preto
      { lat: -22.3147, lng: -49.0606, zooms: [{ z: 11, radius: 1 }, { z: 12, radius: 1 }] }, // Bauru
      { lat: -22.1256, lng: -51.3889, zooms: [{ z: 11, radius: 1 }, { z: 12, radius: 1 }] }, // Presidente Prudente
      { lat: -22.7253, lng: -47.6492, zooms: [{ z: 11, radius: 1 }, { z: 12, radius: 1 }] }, // Piracicaba
      { lat: -23.1864, lng: -46.8842, zooms: [{ z: 11, radius: 1 }, { z: 12, radius: 1 }] }, // Jundiaí
      { lat: -23.4339, lng: -45.0711, zooms: [{ z: 11, radius: 1 }, { z: 12, radius: 1 }] }, // Ubatuba / Litoral Norte
      { lat: -21.2089, lng: -50.4328, zooms: [{ z: 11, radius: 1 }, { z: 12, radius: 1 }] }, // Araçatuba
    ],
  },
  {
    id: 'sp-capital',
    name: 'São Paulo — Capital Completa',
    subtitle: 'Centro, Paulista, Zonas Sul/Oeste/Leste/Norte, Marginais e Congonhas (Ruas Z11–Z15)',
    lat: -23.561414,
    lng: -46.655881,
    radiusKm: 18,
    featured: true,
    bounds: {
      minLat: -23.665,
      maxLat: -23.475,
      minLng: -46.765,
      maxLng: -46.535,
    },
    zooms: [11, 12, 13, 14],
    coreBounds: {
      minLat: -23.622,
      maxLat: -23.525,
      minLng: -46.712,
      maxLng: -46.598,
    },
    coreZoom: 15,
  },
  {
    id: 'sp-metro-gru',
    name: 'Grande SP + Aeroporto GRU & ABC',
    subtitle: 'Guarulhos (GRU), Osasco, Alphaville, Santo André, São Bernardo e Rodovias',
    lat: -23.5505,
    lng: -46.6333,
    radiusKm: 32,
    featured: true,
    bounds: {
      minLat: -23.72,
      maxLat: -23.41,
      minLng: -46.87,
      maxLng: -46.43,
    },
    zooms: [11, 12, 13],
  },
  {
    id: 'sp-centro-rapido',
    name: 'São Paulo — Centro Expandido (Rápido)',
    subtitle: 'Paulista, Sé, Pinheiros, Faria Lima, Ibirapuera e Moema em alta definição',
    lat: -23.565,
    lng: -46.66,
    radiusKm: 9,
    featured: true,
    bounds: {
      minLat: -23.625,
      maxLat: -23.525,
      minLng: -46.71,
      maxLng: -46.605,
    },
    zooms: [12, 13, 14, 15],
  },
  {
    id: 'rj-zona-sul',
    name: 'Rio de Janeiro — Zona Sul & Centro',
    subtitle: 'Copacabana, Ipanema, Botafogo, Centro e Aeroporto SDU',
    lat: -22.951916,
    lng: -43.210487,
    radiusKm: 8,
    bounds: {
      minLat: -23.0,
      maxLat: -22.89,
      minLng: -43.26,
      maxLng: -43.15,
    },
    zooms: [12, 13, 14],
  },
  {
    id: 'df-brasilia',
    name: 'Brasília — Plano Piloto',
    subtitle: 'Asa Sul, Asa Norte, Esplanada e Lago Paranoá',
    lat: -15.797515,
    lng: -47.875267,
    radiusKm: 9,
    bounds: {
      minLat: -15.85,
      maxLat: -15.74,
      minLng: -47.95,
      maxLng: -47.82,
    },
    zooms: [12, 13, 14],
  },
  {
    id: 'pr-curitiba',
    name: 'Curitiba — Centro & Barigui',
    subtitle: 'Centro, Batel, Água Verde e Parque Barigui',
    lat: -25.4284,
    lng: -49.2733,
    radiusKm: 8,
    bounds: {
      minLat: -25.47,
      maxLat: -25.38,
      minLng: -49.34,
      maxLng: -49.22,
    },
    zooms: [12, 13, 14],
  },
  {
    id: 'mg-bh',
    name: 'Belo Horizonte — Centro & Savassi',
    subtitle: 'Savassi, Funcionários, Centro e Pampulha Sul',
    lat: -19.938333,
    lng: -43.934722,
    radiusKm: 8,
    bounds: {
      minLat: -19.97,
      maxLat: -19.89,
      minLng: -43.99,
      maxLng: -43.9,
    },
    zooms: [12, 13, 14],
  },
];

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = request.result;
      const tx = request.transaction;
      if (!db.objectStoreNames.contains('places')) {
        db.createObjectStore('places', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('routes')) {
        db.createObjectStore('routes', { keyPath: 'id' });
      } else if (event.oldVersion < 2 && tx) {
        // Purge legacy straight-line offline routes cached before road-geometry upgrade
        const routesStore = tx.objectStore('routes');
        routesStore.getAllKeys().onsuccess = (ev) => {
          const keys = ((ev.target as IDBRequest).result || []) as string[];
          for (const k of keys) {
            if (
              typeof k === 'string' &&
              (k.startsWith('route-sp-offline-') || k.startsWith('route-offline-'))
            ) {
              routesStore.delete(k);
            }
          }
        };
      }
      if (!db.objectStoreNames.contains('tiles')) {
        db.createObjectStore('tiles');
      }
      if (!db.objectStoreNames.contains('regions')) {
        db.createObjectStore('regions', { keyPath: 'id' });
      }
    };
    request.onsuccess = async () => {
      const db = request.result;
      try {
        await seedInitialPlaces(db);
      } catch {
        // Ignore seed error
      }
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

async function seedInitialPlaces(db: IDBDatabase): Promise<void> {
  return new Promise((resolve) => {
    const tx = db.transaction('places', 'readwrite');
    const store = tx.objectStore('places');
    for (const place of SEED_OFFLINE_PLACES) {
      store.get(place.id).onsuccess = (ev) => {
        const existing = (ev.target as IDBRequest).result;
        if (!existing) {
          store.put({ ...place, savedAt: Date.now() });
        }
      };
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function savePlacesToOfflineCache(places: PlaceResult[]): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction('places', 'readwrite');
    const store = tx.objectStore('places');
    for (const p of places) {
      const req = store.get(p.id);
      req.onsuccess = () => {
        const existing = req.result as PlaceResult | undefined;
        store.put({
          ...p,
          isFavorite: existing?.isFavorite ?? p.isFavorite,
          favoriteSlot: existing?.favoriteSlot ?? p.favoriteSlot,
          savedAt: Date.now(),
        });
      };
    }
  } catch {
    // Ignore cache write errors
  }
}

export async function toggleFavoritePlace(
  place: PlaceResult,
  slot?: 'home' | 'work' | 'star'
): Promise<PlaceResult> {
  const updated: PlaceResult = {
    ...place,
    isFavorite: slot ? true : !place.isFavorite,
    favoriteSlot: slot ?? (place.isFavorite ? undefined : 'star'),
    savedAt: Date.now(),
  };
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction('places', 'readwrite');
      const store = tx.objectStore('places');
      if (slot === 'home' || slot === 'work') {
        store.getAll().onsuccess = (ev) => {
          const all = ((ev.target as IDBRequest).result || []) as PlaceResult[];
          for (const item of all) {
            if (item.favoriteSlot === slot && item.id !== updated.id) {
              store.put({ ...item, favoriteSlot: 'star' });
            }
          }
          store.put(updated);
        };
      } else {
        store.put(updated);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
  return updated;
}

export async function getAllCachedPlaces(): Promise<PlaceResult[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction('places', 'readonly');
      const req = tx.objectStore('places').getAll();
      req.onsuccess = () => {
        const list = (req.result || []) as PlaceResult[];
        resolve(list.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0)));
      };
      req.onerror = () => resolve(SEED_OFFLINE_PLACES);
    });
  } catch {
    return SEED_OFFLINE_PLACES;
  }
}

export async function searchOfflinePlaces(
  query: string,
  userLat?: number,
  userLng?: number
): Promise<PlaceResult[]> {
  const all = await getAllCachedPlaces();
  const normalized = query
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (!normalized) return all.slice(0, 10);

  const stopWords = new Set(['de', 'da', 'do', 'das', 'dos', 'em', 'na', 'no', 'e', 'a', 'o', 'proximo', 'perto']);
  const tokens = normalized
    .split(/\s+/)
    .filter((t) => t.length > 0 && !stopWords.has(t));
  const activeTokens = tokens.length > 0 ? tokens : normalized.split(/\s+/).filter(Boolean);

  const scored = all
    .map((place) => {
      const hay = `${place.name} ${place.address} ${place.category}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      let matched = 0;
      let score = 0;
      for (const tok of activeTokens) {
        if (hay.includes(tok)) {
          matched += 1;
          score += 12;
        }
      }
      if (hay.includes(normalized)) {
        score += 20;
      }
      if (typeof userLat === 'number' && typeof userLng === 'number') {
        const distKm = haversineMeters(userLat, userLng, place.lat, place.lng) / 1000;
        score += Math.max(0, 6 - distKm / 40);
      }
      return { place, matched, score };
    })
    .filter((item) => item.matched > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.place);

  return scored.slice(0, 10);
}

export async function saveRouteToOfflineCache(route: ComputedRoute): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction('routes', 'readwrite');
      tx.objectStore('routes').put(route);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
}

export async function getCachedRoutes(): Promise<ComputedRoute[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction('routes', 'readonly');
      const req = tx.objectStore('routes').getAll();
      req.onsuccess = () => {
        const list = (req.result || []) as ComputedRoute[];
        resolve(list.sort((a, b) => b.cachedAt - a.cachedAt));
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function findCachedRouteForDestination(
  origin: { lat: number; lng: number },
  dest: PlaceResult
): Promise<ComputedRoute | null> {
  const routes = await getCachedRoutes();
  const realMatch = routes.find((r) => {
    const sameDest =
      r.destination.id === dest.id ||
      haversineMeters(r.destination.lat, r.destination.lng, dest.lat, dest.lng) < 200;
    const nearOrigin = haversineMeters(r.origin.lat, r.origin.lng, origin.lat, origin.lng) < 150;
    return !r.isOfflineGenerated && sameDest && nearOrigin && r.geometry.length >= 6;
  });
  if (realMatch) return realMatch;

  for (const r of routes) {
    if (r.id.startsWith('route-sp-offline-') || r.id.startsWith('route-offline-')) {
      continue;
    }
    const sameDest =
      r.destination.id === dest.id ||
      haversineMeters(r.destination.lat, r.destination.lng, dest.lat, dest.lng) < 200;
    const nearOrigin = haversineMeters(r.origin.lat, r.origin.lng, origin.lat, origin.lng) < 150;
    if (sameDest && nearOrigin && r.geometry.length >= 8) {
      return r;
    }
  }
  return null;
}

/**
 * Computes an offline route. Inside São Paulo State & Capital, uses the embedded curved
 * road & highway graph + Dijkstra shortest path. Elsewhere offline, uses orthogonal street-grid stepping.
 */
export function buildOfflineFallbackRoute(
  origin: { lat: number; lng: number; label: string },
  destination: PlaceResult
): ComputedRoute {
  const spGraphRoute = buildSaoPauloGraphRoute(origin, destination);
  if (spGraphRoute) {
    return spGraphRoute;
  }

  const totalDirect = haversineMeters(origin.lat, origin.lng, destination.lat, destination.lng);
  const dLat = destination.lat - origin.lat;
  const dLng = destination.lng - origin.lng;

  // Orthogonal street-grid waypoints (North/South then East/West arterial corridors) instead of diagonal straight line
  const p0: [number, number] = [origin.lat, origin.lng];
  const p1: [number, number] = [origin.lat + dLat * 0.48, origin.lng];
  const p2: [number, number] = [origin.lat + dLat * 0.48, origin.lng + dLng * 0.55];
  const p3: [number, number] = [destination.lat, origin.lng + dLng * 0.55];
  const p4: [number, number] = [destination.lat, destination.lng];

  const rawWaypoints: Array<[number, number]> = [p0, p1, p2, p3, p4];
  const waypoints: Array<[number, number]> = [p0];
  for (let i = 1; i < rawWaypoints.length; i++) {
    const prev = waypoints[waypoints.length - 1];
    if (haversineMeters(prev[0], prev[1], rawWaypoints[i][0], rawWaypoints[i][1]) > 35) {
      waypoints.push(rawWaypoints[i]);
    }
  }
  if (waypoints.length < 2) waypoints.push(p4);

  const geometry: Array<[number, number]> = [];
  for (let seg = 0; seg < waypoints.length - 1; seg++) {
    const a = waypoints[seg];
    const b = waypoints[seg + 1];
    const subs = 10;
    for (let i = 0; i < subs; i++) {
      const t = i / subs;
      geometry.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  geometry.push(waypoints[waypoints.length - 1]);

  let totalRoadDist = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    totalRoadDist += haversineMeters(
      waypoints[i][0],
      waypoints[i][1],
      waypoints[i + 1][0],
      waypoints[i + 1][1]
    );
  }
  totalRoadDist = Math.max(150, Math.round(totalRoadDist));

  const avgSpeedMps = 11.5;
  const steps: RouteStep[] = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const curr = waypoints[i];
    const next = waypoints[i + 1];
    const segDist = Math.max(40, Math.round(haversineMeters(curr[0], curr[1], next[0], next[1])));
    if (i === 0) {
      steps.push({
        id: 'off-step-0',
        instruction: `Siga pela via de acesso em direção a ${destination.name} (Modo Offline)`,
        maneuverKey: 'depart',
        streetName: 'Via Arterial Offline',
        distanceMeters: segDist,
        durationSeconds: Math.round(segDist / avgSpeedMps),
        lat: curr[0],
        lng: curr[1],
      });
    } else {
      const prevPt = waypoints[i - 1];
      const b1 = bearingDegrees(prevPt[0], prevPt[1], curr[0], curr[1]);
      const b2 = bearingDegrees(curr[0], curr[1], next[0], next[1]);
      const diff = ((b2 - b1 + 540) % 360) - 180;
      const isRight = diff > 20;
      const isLeft = diff < -20;
      steps.push({
        id: `off-step-${i}`,
        instruction: isRight
          ? 'Vire à direita na via transversal'
          : isLeft
            ? 'Vire à esquerda na via transversal'
            : 'Siga em frente pela via de acesso',
        maneuverKey: isRight ? 'turn-right' : isLeft ? 'turn-left' : 'straight',
        streetName:
          i === waypoints.length - 2
            ? destination.address.split(',')[0] || destination.name
            : 'Corredor Urbano Offline',
        distanceMeters: segDist,
        durationSeconds: Math.round(segDist / avgSpeedMps),
        lat: curr[0],
        lng: curr[1],
      });
    }
  }

  steps.push({
    id: 'off-step-arrive',
    instruction: `Você chegou ao destino: ${destination.name}`,
    maneuverKey: 'arrive',
    streetName: destination.name,
    distanceMeters: 0,
    durationSeconds: 0,
    lat: destination.lat,
    lng: destination.lng,
  });

  return {
    id: `route-grid-offline-${destination.id}`,
    origin,
    destination,
    distanceMeters: Math.round(totalDirect > 0 ? totalRoadDist : 150),
    durationSeconds: Math.max(60, Math.round(totalRoadDist / avgSpeedMps)),
    geometry,
    steps,
    isOfflineGenerated: true,
    cachedAt: Date.now(),
  };
}

// Tile cache helpers for offline map rendering
export async function getCachedTileBlob(key: string): Promise<Blob | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction('tiles', 'readonly');
      const req = tx.objectStore('tiles').get(key);
      req.onsuccess = () => resolve((req.result as Blob) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function putCachedTileBlob(key: string, blob: Blob): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction('tiles', 'readwrite');
      tx.objectStore('tiles').put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
}

export async function clearCachedTiles(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(['tiles', 'regions'], 'readwrite');
      tx.objectStore('tiles').clear();
      tx.objectStore('regions').clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
}

export async function getCachedTileCount(): Promise<number> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction('tiles', 'readonly');
      const req = tx.objectStore('tiles').count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });
  } catch {
    return 0;
  }
}

export async function getCachedTileStats(): Promise<{ tileCount: number; approxMb: number }> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction('tiles', 'readonly');
      const req = tx.objectStore('tiles').getAll();
      req.onsuccess = () => {
        const blobs = (req.result || []) as Blob[];
        let bytes = 0;
        for (const b of blobs) {
          bytes += b?.size || 0;
        }
        resolve({
          tileCount: blobs.length,
          approxMb: Number((bytes / (1024 * 1024)).toFixed(1)),
        });
      };
      req.onerror = () => resolve({ tileCount: 0, approxMb: 0 });
    });
  } catch {
    return { tileCount: 0, approxMb: 0 };
  }
}

export async function saveOfflineRegionPack(pack: OfflineRegionPack): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction('regions', 'readwrite');
      tx.objectStore('regions').put(pack);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
}

export async function deleteOfflineRegionPack(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction('regions', 'readwrite');
      tx.objectStore('regions').delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
}

export async function getOfflineRegionPacks(): Promise<OfflineRegionPack[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction('regions', 'readonly');
      const req = tx.objectStore('regions').getAll();
      req.onsuccess = () => resolve((req.result || []) as OfflineRegionPack[]);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export function latLngToTile(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const x = Math.floor(((lng + 180) / 360) * Math.pow(2, zoom));
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * Math.pow(2, zoom)
  );
  return { x, y };
}

export function getTileKeyAndUrl(
  provider: string,
  isDark: boolean,
  z: number,
  x: number,
  y: number
): { key: string; url: string | null } {
  if (provider === 'offline-vector') {
    return { key: `offline-vector/${z}/${x}/${y}`, url: null };
  }
  if (provider === 'osm') {
    const sub = ['a', 'b', 'c'][Math.abs(x + y) % 3];
    return {
      key: `osm/${z}/${x}/${y}`,
      url: `https://${sub}.tile.openstreetmap.org/${z}/${x}/${y}.png`,
    };
  }
  if (provider === 'satellite') {
    return {
      key: `satellite/${z}/${x}/${y}`,
      url: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
    };
  }
  if (provider === 'terrain') {
    const sub = ['a', 'b', 'c'][Math.abs(x + y) % 3];
    return {
      key: `terrain/${z}/${x}/${y}`,
      url: `https://${sub}.tile.opentopomap.org/${z}/${x}/${y}.png`,
    };
  }
  const themeSlug = isDark ? 'dark_all' : 'rastertiles/voyager';
  const sub = ['a', 'b', 'c', 'd'][Math.abs(x + y) % 4];
  return {
    key: `${themeSlug}/${z}/${x}/${y}`,
    url: `https://${sub}.basemaps.cartocdn.com/${themeSlug}/${z}/${x}/${y}.png`,
  };
}

function enumerateBoundsTiles(
  bounds: OfflineBounds,
  zooms: number[],
  effectiveProvider: string,
  themesToCache: boolean[],
  seenKeys: Set<string>,
  tasks: Array<{ key: string; url: string }>
) {
  for (const z of zooms) {
    const nw = latLngToTile(bounds.maxLat, bounds.minLng, z);
    const se = latLngToTile(bounds.minLat, bounds.maxLng, z);
    const minX = Math.min(nw.x, se.x);
    const maxX = Math.max(nw.x, se.x);
    const minY = Math.min(nw.y, se.y);
    const maxY = Math.max(nw.y, se.y);

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (const themeDark of themesToCache) {
          const { key, url } = getTileKeyAndUrl(effectiveProvider, themeDark, z, x, y);
          if (url && !seenKeys.has(key)) {
            seenKeys.add(key);
            tasks.push({ key, url });
          }
        }
      }
    }
  }
}

export interface DownloadRegionOptions {
  preset?: OfflineRegionPreset;
  name: string;
  subtitle?: string;
  lat: number;
  lng: number;
  isDark: boolean;
  mapProvider?: string;
  includeBothThemes?: boolean;
  onProgress?: (stats: {
    done: number;
    total: number;
    saved: number;
    bytes: number;
  }) => void;
}

async function fetchTileWithFallback(url: string): Promise<Blob | null> {
  try {
    const res = await fetch(url, {
      mode: 'cors',
      signal: AbortSignal.timeout(7000),
    });
    if (res.ok) {
      const blob = await res.blob();
      if (blob.size > 0) return blob;
    }
  } catch {
    // Fallback to same-origin allowlisted tile proxy
  }

  try {
    const proxyRes = await fetch(`/api/tile-proxy?url=${encodeURIComponent(url)}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (proxyRes.ok) {
      const blob = await proxyRes.blob();
      if (blob.size > 0) return blob;
    }
  } catch {
    // Ignore
  }
  return null;
}

async function prewarmSaoPauloOfflineRoutes(): Promise<void> {
  const origin = { lat: -23.561414, lng: -46.655881, label: 'Av. Paulista, São Paulo' };
  const keyIds = new Set([
    'seed-sp-ibirapuera',
    'seed-sp-cgh',
    'seed-sp-gru',
    'seed-sp-se',
    'seed-sp-barra-funda',
    'seed-sp-faria-lima',
    'seed-sp-campinas',
    'seed-sp-santos',
    'seed-sp-sjc',
  ]);
  for (const place of SEED_OFFLINE_PLACES) {
    if (!keyIds.has(place.id)) continue;
    let cachedReal = false;
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      try {
        const res = await fetch('/api/route', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            origin: { lat: origin.lat, lng: origin.lng },
            destination: { lat: place.lat, lng: place.lng },
          }),
          signal: AbortSignal.timeout(7000),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            distanceMeters: number;
            durationSeconds: number;
            geometry: Array<[number, number]>;
            steps: RouteStep[];
          };
          if (data.geometry?.length >= 2) {
            await saveRouteToOfflineCache({
              id: `route-${place.id}-${Math.round(origin.lat * 100)}-${Math.round(origin.lng * 100)}`,
              origin,
              destination: place,
              distanceMeters: data.distanceMeters,
              durationSeconds: data.durationSeconds,
              geometry: data.geometry,
              steps: data.steps,
              isOfflineGenerated: false,
              cachedAt: Date.now(),
            });
            cachedReal = true;
          }
        }
      } catch {
        // Fall back to embedded curved road graph below
      }
    }
    if (!cachedReal) {
      const route = buildOfflineFallbackRoute(origin, place);
      await saveRouteToOfflineCache(route);
    }
  }
}

/**
 * Downloads multi-zoom bounding-box or radius map tiles into IndexedDB so the region works 100% offline.
 */
export async function downloadOfflineRegionTiles(
  options: DownloadRegionOptions
): Promise<OfflineRegionPack> {
  const {
    preset,
    name,
    subtitle,
    lat,
    lng,
    isDark,
    mapProvider = 'carto',
    includeBothThemes = true,
    onProgress,
  } = options;

  // If user is currently in vector-only mode, download CartoDB raster tiles so offline raster map is rich
  const effectiveProvider = mapProvider === 'offline-vector' ? 'carto' : mapProvider;
  const themesToCache =
    effectiveProvider === 'carto' && includeBothThemes ? [isDark, !isDark] : [isDark];

  const tasks: Array<{ key: string; url: string }> = [];
  const seenKeys = new Set<string>();

  if (preset) {
    enumerateBoundsTiles(
      preset.bounds,
      preset.zooms,
      effectiveProvider,
      themesToCache,
      seenKeys,
      tasks
    );
    if (preset.coreBounds && preset.coreZoom) {
      enumerateBoundsTiles(
        preset.coreBounds,
        [preset.coreZoom],
        effectiveProvider,
        themesToCache,
        seenKeys,
        tasks
      );
    }
    if (preset.hubPoints) {
      for (const hub of preset.hubPoints) {
        for (const { z, radius } of hub.zooms) {
          const center = latLngToTile(hub.lat, hub.lng, z);
          for (let dx = -radius; dx <= radius; dx++) {
            for (let dy = -radius; dy <= radius; dy++) {
              for (const themeDark of themesToCache) {
                const { key, url } = getTileKeyAndUrl(
                  effectiveProvider,
                  themeDark,
                  z,
                  center.x + dx,
                  center.y + dy
                );
                if (url && !seenKeys.has(key)) {
                  seenKeys.add(key);
                  tasks.push({ key, url });
                }
              }
            }
          }
        }
      }
    }
  } else {
    const zooms = [
      { z: 12, radius: 2 },
      { z: 13, radius: 3 },
      { z: 14, radius: 3 },
      { z: 15, radius: 2 },
    ];
    for (const { z, radius } of zooms) {
      const center = latLngToTile(lat, lng, z);
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dy = -radius; dy <= radius; dy++) {
          for (const themeDark of themesToCache) {
            const { key, url } = getTileKeyAndUrl(
              effectiveProvider,
              themeDark,
              z,
              center.x + dx,
              center.y + dy
            );
            if (url && !seenKeys.has(key)) {
              seenKeys.add(key);
              tasks.push({ key, url });
            }
          }
        }
      }
    }
  }

  let done = 0;
  let saved = 0;
  let bytes = 0;
  const total = tasks.length;
  onProgress?.({ done: 0, total, saved: 0, bytes: 0 });

  const batchSize = 8;
  for (let i = 0; i < tasks.length; i += batchSize) {
    const slice = tasks.slice(i, i + batchSize);
    await Promise.all(
      slice.map(async (t) => {
        try {
          const existing = await getCachedTileBlob(t.key);
          if (existing && existing.size > 0) {
            saved += 1;
            bytes += existing.size;
          } else {
            const blob = await fetchTileWithFallback(t.url);
            if (blob) {
              await putCachedTileBlob(t.key, blob);
              saved += 1;
              bytes += blob.size;
            }
          }
        } catch {
          // Skip individual tile failure
        } finally {
          done += 1;
          onProgress?.({ done, total, saved, bytes });
        }
      })
    );
  }

  if (saved === 0) {
    throw new Error('Não foi possível baixar os blocos de mapa. Verifique a conexão com a internet.');
  }

  // Ensure São Paulo POIs and starter offline routes are cached
  await savePlacesToOfflineCache(SEED_OFFLINE_PLACES);
  if (preset?.id.startsWith('sp-') || name.toLowerCase().includes('são paulo')) {
    await prewarmSaoPauloOfflineRoutes();
  }

  const pack: OfflineRegionPack = {
    id: preset?.id || `pack-${lat.toFixed(2)}-${lng.toFixed(2)}`,
    name,
    subtitle: subtitle || preset?.subtitle,
    lat,
    lng,
    radiusKm: preset?.radiusKm || 8,
    tileCount: saved,
    sizeBytes: bytes,
    downloadedAt: Date.now(),
    includesBothThemes: effectiveProvider === 'carto' && includeBothThemes,
    mapProvider: effectiveProvider,
  };
  await saveOfflineRegionPack(pack);
  return pack;
}
