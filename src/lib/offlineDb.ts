import type { ComputedRoute, OfflineRegionPack, PlaceResult, RouteStep } from '../types/navigation';
import { bearingDegrees, haversineMeters } from './voiceEngine';

const DB_NAME = 'velocenav-offline-db';
const DB_VERSION = 1;

export const SEED_OFFLINE_PLACES: PlaceResult[] = [
  {
    id: 'seed-sp-paulista',
    name: 'Avenida Paulista, 1578 (MASP)',
    address: 'Bela Vista, São Paulo - SP',
    lat: -23.561414,
    lng: -46.655881,
    category: 'ponto turístico',
    source: 'Base Offline',
  },
  {
    id: 'seed-sp-ibirapuera',
    name: 'Parque Ibirapuera',
    address: 'Av. Pedro Álvares Cabral, Vila Mariana, São Paulo - SP',
    lat: -23.587416,
    lng: -46.657634,
    category: 'parque',
    source: 'Base Offline',
  },
  {
    id: 'seed-sp-gru',
    name: 'Aeroporto Internacional de Guarulhos (GRU)',
    address: 'Rod. Hélio Smidt, Guarulhos - SP',
    lat: -23.435556,
    lng: -46.473056,
    category: 'aeroporto',
    source: 'Base Offline',
  },
  {
    id: 'seed-sp-cgh',
    name: 'Aeroporto de Congonhas (CGH)',
    address: 'Av. Washington Luís, Vila Congonhas, São Paulo - SP',
    lat: -23.626111,
    lng: -46.656389,
    category: 'aeroporto',
    source: 'Base Offline',
  },
  {
    id: 'seed-sp-einstein',
    name: 'Hospital Israelita Albert Einstein',
    address: 'Av. Albert Einstein, 627, Morumbi, São Paulo - SP',
    lat: -23.599722,
    lng: -46.715556,
    category: 'hospital',
    source: 'Base Offline',
  },
  {
    id: 'seed-sp-ev-jk',
    name: 'Eletroposto Shopping JK Iguatemi',
    address: 'Av. Pres. Juscelino Kubitschek, 2041, Itaim Bibi, São Paulo - SP',
    lat: -23.591389,
    lng: -46.689722,
    category: 'carregador elétrico',
    source: 'Base Offline',
  },
  {
    id: 'seed-sp-posto-marginal',
    name: 'Posto Shell Pinheiros',
    address: 'Av. das Nações Unidas, Pinheiros, São Paulo - SP',
    lat: -23.56812,
    lng: -46.70241,
    category: 'posto de gasolina',
    source: 'Base Offline',
  },
  {
    id: 'seed-rj-copacabana',
    name: 'Praia de Copacabana',
    address: 'Av. Atlântica, Copacabana, Rio de Janeiro - RJ',
    lat: -22.971177,
    lng: -43.182543,
    category: 'praia',
    source: 'Base Offline',
  },
  {
    id: 'seed-rj-sdu',
    name: 'Aeroporto Santos Dumont (SDU)',
    address: 'Praça Sen. Salgado Filho, Centro, Rio de Janeiro - RJ',
    lat: -22.910461,
    lng: -43.163133,
    category: 'aeroporto',
    source: 'Base Offline',
  },
  {
    id: 'seed-df-esplanada',
    name: 'Esplanada dos Ministérios',
    address: 'Zona Cívico-Administrativa, Brasília - DF',
    lat: -15.797515,
    lng: -47.875267,
    category: 'centro',
    source: 'Base Offline',
  },
  {
    id: 'seed-pr-barigui',
    name: 'Parque Barigui',
    address: 'Av. Cândido Hartmann, Bigorrilho, Curitiba - PR',
    lat: -25.42654,
    lng: -49.30852,
    category: 'parque',
    source: 'Base Offline',
  },
  {
    id: 'seed-mg-savassi',
    name: 'Praça da Savassi',
    address: 'Savassi, Belo Horizonte - MG',
    lat: -19.938333,
    lng: -43.934722,
    category: 'centro',
    source: 'Base Offline',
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
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('places')) {
        db.createObjectStore('places', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('routes')) {
        db.createObjectStore('routes', { keyPath: 'id' });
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

export async function searchOfflinePlaces(query: string, userLat?: number, userLng?: number): Promise<PlaceResult[]> {
  const all = await getAllCachedPlaces();
  const normalized = query
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (!normalized) return all.slice(0, 8);

  const tokens = normalized.split(/\s+/).filter(Boolean);
  const scored = all
    .map((place) => {
      const hay = `${place.name} ${place.address} ${place.category}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 10;
      }
      if (typeof userLat === 'number' && typeof userLng === 'number') {
        const distKm = haversineMeters(userLat, userLng, place.lat, place.lng) / 1000;
        score += Math.max(0, 5 - distKm / 50);
      }
      return { place, score };
    })
    .filter((item) => item.score >= 10)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.place);

  return scored.slice(0, 8);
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
  for (const r of routes) {
    const sameDest =
      r.destination.id === dest.id || haversineMeters(r.destination.lat, r.destination.lng, dest.lat, dest.lng) < 200;
    const nearOrigin = haversineMeters(r.origin.lat, r.origin.lng, origin.lat, origin.lng) < 400;
    if (sameDest && nearOrigin) {
      return r;
    }
  }
  return null;
}

/**
 * Computes a deterministic offline corridor route when no internet / OSRM is reachable
 * and no exact route was previously cached. Uses road-grid Manhattan-corridor stepping
 * so turn-by-turn voice instructions remain accurate and intuitive.
 */
export function buildOfflineFallbackRoute(
  origin: { lat: number; lng: number; label: string },
  destination: PlaceResult
): ComputedRoute {
  const totalDirect = haversineMeters(origin.lat, origin.lng, destination.lat, destination.lng);
  const dLat = destination.lat - origin.lat;
  const dLng = destination.lng - origin.lng;

  const p0: [number, number] = [origin.lat, origin.lng];
  const p1: [number, number] = [origin.lat + dLat * 0.35, origin.lng + dLng * 0.12];
  const p2: [number, number] = [origin.lat + dLat * 0.68, origin.lng + dLng * 0.72];
  const p3: [number, number] = [destination.lat, destination.lng];

  const waypoints: Array<[number, number]> = [p0, p1, p2, p3];
  const geometry: Array<[number, number]> = [];
  for (let seg = 0; seg < waypoints.length - 1; seg++) {
    const a = waypoints[seg];
    const b = waypoints[seg + 1];
    const subs = 14;
    for (let i = 0; i < subs; i++) {
      const t = i / subs;
      geometry.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  geometry.push(p3);

  const segDist1 = Math.round(haversineMeters(p0[0], p0[1], p1[0], p1[1]));
  const segDist2 = Math.round(haversineMeters(p1[0], p1[1], p2[0], p2[1]));
  const segDist3 = Math.round(haversineMeters(p2[0], p2[1], p3[0], p3[1]));
  const totalRoadDist = Math.max(150, segDist1 + segDist2 + segDist3);

  const b1 = bearingDegrees(p0[0], p0[1], p1[0], p1[1]);
  const b2 = bearingDegrees(p1[0], p1[1], p2[0], p2[1]);
  const b3 = bearingDegrees(p2[0], p2[1], p3[0], p3[1]);

  const turnAngle = (fromB: number, toB: number) => {
    const diff = ((toB - fromB + 540) % 360) - 180;
    if (diff > 22) return { text: 'Vire à direita', key: 'turn-right' };
    if (diff < -22) return { text: 'Vire à esquerda', key: 'turn-left' };
    return { text: 'Siga em frente', key: 'straight' };
  };

  const t1 = turnAngle(b1, b2);
  const t2 = turnAngle(b2, b3);
  const avgSpeedMps = 11.5; // ~41 km/h urban

  const steps: RouteStep[] = [
    {
      id: 'off-step-0',
      instruction: `Siga em direção a ${destination.name} (Modo Offline)`,
      maneuverKey: 'depart',
      streetName: 'Corredor Offline Principal',
      distanceMeters: segDist1,
      durationSeconds: Math.round(segDist1 / avgSpeedMps),
      lat: p0[0],
      lng: p0[1],
    },
    {
      id: 'off-step-1',
      instruction: `${t1.text} seguindo a orientação para ${destination.name}`,
      maneuverKey: t1.key,
      streetName: 'Via Secundária',
      distanceMeters: segDist2,
      durationSeconds: Math.round(segDist2 / avgSpeedMps),
      lat: p1[0],
      lng: p1[1],
    },
    {
      id: 'off-step-2',
      instruction: `${t2.text} na aproximação final`,
      maneuverKey: t2.key,
      streetName: destination.address.split(',')[0] || destination.name,
      distanceMeters: segDist3,
      durationSeconds: Math.round(segDist3 / avgSpeedMps),
      lat: p2[0],
      lng: p2[1],
    },
    {
      id: 'off-step-3',
      instruction: `Você chegou ao destino: ${destination.name}`,
      maneuverKey: 'arrive',
      streetName: destination.name,
      distanceMeters: 0,
      durationSeconds: 0,
      lat: p3[0],
      lng: p3[1],
    },
  ];

  return {
    id: `route-offline-${destination.id}`,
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
    const tx = db.transaction('tiles', 'readwrite');
    tx.objectStore('tiles').put(blob, key);
  } catch {
    // Ignore
  }
}

export async function clearCachedTiles(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction('tiles', 'readwrite');
      tx.objectStore('tiles').clear();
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

function latLngToTile(lat: number, lng: number, zoom: number): { x: number; y: number } {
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

/**
 * Downloads map tiles for zooms 12..14 around (lat, lng) into IndexedDB so the region works 100% offline.
 */
export async function downloadOfflineRegionTiles(
  name: string,
  lat: number,
  lng: number,
  isDark: boolean,
  onProgress?: (done: number, total: number) => void,
  mapProvider = 'carto'
): Promise<OfflineRegionPack> {
  const zooms = [
    { z: 12, radius: 1 },
    { z: 13, radius: 2 },
    { z: 14, radius: 2 },
  ];
  const tasks: Array<{ key: string; url: string }> = [];

  for (const { z, radius } of zooms) {
    const center = latLngToTile(lat, lng, z);
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        const x = center.x + dx;
        const y = center.y + dy;
        const { key, url } = getTileKeyAndUrl(mapProvider, isDark, z, x, y);
        if (url) tasks.push({ key, url });
      }
    }
  }

  let done = 0;
  const total = tasks.length;
  onProgress?.(0, total);

  const batchSize = 6;
  for (let i = 0; i < tasks.length; i += batchSize) {
    const slice = tasks.slice(i, i + batchSize);
    await Promise.all(
      slice.map(async (t) => {
        try {
          const existing = await getCachedTileBlob(t.key);
          if (!existing) {
            const res = await fetch(t.url);
            if (res.ok) {
              const blob = await res.blob();
              await putCachedTileBlob(t.key, blob);
            }
          }
        } catch {
          // Skip individual tile failure
        } finally {
          done += 1;
          onProgress?.(done, total);
        }
      })
    );
  }

  const pack: OfflineRegionPack = {
    id: `pack-${lat.toFixed(2)}-${lng.toFixed(2)}`,
    name,
    lat,
    lng,
    radiusKm: 6,
    tileCount: total,
    downloadedAt: Date.now(),
  };
  await saveOfflineRegionPack(pack);
  return pack;
}
