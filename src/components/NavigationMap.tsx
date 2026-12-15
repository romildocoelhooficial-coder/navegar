import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { ComputedRoute, MapProviderId, PlaceResult } from '../types/navigation';
import { getCachedTileBlob, getTileKeyAndUrl, putCachedTileBlob } from '../lib/offlineDb';
import { getSaoPauloVectorPolylines } from '../lib/spOfflineData';

interface NavigationMapProps {
  vehiclePos: { lat: number; lng: number };
  heading: number;
  headingUp: boolean;
  isDark: boolean;
  isOnline: boolean;
  mapProvider: MapProviderId;
  defaultZoom: number;
  followVehicle: boolean;
  onUserPan: () => void;
  places: PlaceResult[];
  selectedPlace: PlaceResult | null;
  onSelectPlace: (place: PlaceResult) => void;
  activeRoute: ComputedRoute | null;
  isNavigating: boolean;
  recenterSignal: number;
}

function drawOfflineGridTile(
  ctx: CanvasRenderingContext2D,
  size: number,
  coords: L.Coords,
  isDark: boolean,
  label: string
) {
  ctx.fillStyle = isDark ? '#0B0E14' : '#EEF2F7';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.07)';
  ctx.lineWidth = 1;

  const step = 64;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  ctx.strokeStyle = isDark ? 'rgba(47, 128, 255, 0.14)' : 'rgba(29, 99, 237, 0.12)';
  ctx.strokeRect(0.5, 0.5, size - 1, size - 1);

  ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(71, 85, 105, 0.32)';
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.fillText(`${label} Z${coords.z}`, 10, 18);
}

async function findAnyCachedTileBlob(
  provider: MapProviderId,
  dark: boolean,
  z: number,
  x: number,
  y: number
): Promise<Blob | null> {
  const candidates: Array<{ p: string; d: boolean }> = [{ p: provider, d: dark }];
  if (provider === 'carto') {
    candidates.push({ p: 'carto', d: !dark });
  } else if (provider !== 'offline-vector') {
    candidates.push({ p: 'carto', d: dark }, { p: 'carto', d: !dark }, { p: 'osm', d: dark });
  } else {
    candidates.push({ p: 'carto', d: dark }, { p: 'carto', d: !dark });
  }

  for (const cand of candidates) {
    const { key } = getTileKeyAndUrl(cand.p, cand.d, z, x, y);
    const blob = await getCachedTileBlob(key);
    if (blob && blob.size > 0) return blob;
  }
  return null;
}

async function findCachedTileOrParent(
  provider: MapProviderId,
  dark: boolean,
  z: number,
  x: number,
  y: number
): Promise<{ blob: Blob; pz: number; px: number; py: number } | null> {
  const exact = await findAnyCachedTileBlob(provider, dark, z, x, y);
  if (exact) {
    return { blob: exact, pz: z, px: x, py: y };
  }

  const minZoom = Math.max(7, z - 6);
  for (let pz = z - 1; pz >= minZoom; pz--) {
    const scale = Math.pow(2, z - pz);
    const px = Math.floor(x / scale);
    const py = Math.floor(y / scale);
    const parentBlob = await findAnyCachedTileBlob(provider, dark, pz, px, py);
    if (parentBlob) {
      return { blob: parentBlob, pz, px, py };
    }
  }
  return null;
}

export const NavigationMap: React.FC<NavigationMapProps> = ({
  vehiclePos,
  heading,
  headingUp,
  isDark,
  isOnline,
  mapProvider,
  defaultZoom,
  followVehicle,
  onUserPan,
  places,
  selectedPlace,
  onSelectPlace,
  activeRoute,
  isNavigating,
  recenterSignal,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.GridLayer | null>(null);
  const vectorRoadsLayerRef = useRef<L.LayerGroup | null>(null);
  const vehicleMarkerRef = useRef<L.Marker | null>(null);
  const placesLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const isDarkRef = useRef(isDark);
  const isOnlineRef = useRef(isOnline);
  const mapProviderRef = useRef<MapProviderId>(mapProvider);
  const lastFittedRouteIdRef = useRef<string | null>(null);
  const prevHeadingRef = useRef<number>(heading);
  const cumulativeHeadingRotRef = useRef<number>(-heading);

  isDarkRef.current = isDark;
  isOnlineRef.current = isOnline;
  mapProviderRef.current = mapProvider;

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [vehiclePos.lat, vehiclePos.lng],
      zoom: defaultZoom || 15,
      zoomControl: false,
      attributionControl: false,
    });

    const OfflineCachedLayer = L.GridLayer.extend({
      createTile: function (coords: L.Coords, done: L.DoneCallback) {
        const tile = document.createElement('canvas');
        const size = this.getTileSize();
        tile.width = size.x;
        tile.height = size.y;
        const ctx = tile.getContext('2d');
        if (!ctx) {
          done(undefined, tile);
          return tile;
        }

        const dark = isDarkRef.current;
        const provider = mapProviderRef.current;
        const { key, url } = getTileKeyAndUrl(provider, dark, coords.z, coords.x, coords.y);

        drawOfflineGridTile(
          ctx,
          size.x,
          coords,
          dark,
          provider === 'offline-vector' ? 'VETOR' : 'OFFLINE'
        );

        const drawCroppedBlob = (blob: Blob, pz: number, px: number, py: number) => {
          const objUrl = URL.createObjectURL(blob);
          const img = new Image();
          img.onload = () => {
            ctx.clearRect(0, 0, size.x, size.y);
            if (pz === coords.z) {
              ctx.drawImage(img, 0, 0, size.x, size.y);
            } else {
              const scale = Math.pow(2, coords.z - pz);
              const subX = coords.x - px * scale;
              const subY = coords.y - py * scale;
              const sw = img.naturalWidth / scale;
              const sh = img.naturalHeight / scale;
              ctx.imageSmoothingEnabled = true;
              ctx.drawImage(img, subX * sw, subY * sh, sw, sh, 0, 0, size.x, size.y);
            }
            URL.revokeObjectURL(objUrl);
            done(undefined, tile);
          };
          img.onerror = () => {
            URL.revokeObjectURL(objUrl);
            done(undefined, tile);
          };
          img.src = objUrl;
        };

        if (!url || provider === 'offline-vector') {
          done(undefined, tile);
          return tile;
        }

        const canUseNetwork = isOnlineRef.current && navigator.onLine;

        getCachedTileBlob(key)
          .then(async (exactCached) => {
            if (exactCached && exactCached.size > 0) {
              drawCroppedBlob(exactCached, coords.z, coords.x, coords.y);
              return;
            }

            if (canUseNetwork) {
              try {
                const res = await fetch(url, { mode: 'cors', signal: AbortSignal.timeout(5500) });
                if (res.ok) {
                  const blob = await res.blob();
                  if (blob.size > 0) {
                    void putCachedTileBlob(key, blob);
                    drawCroppedBlob(blob, coords.z, coords.x, coords.y);
                    return;
                  }
                }
              } catch {
                // Fall back to cached parent/alternate tiles
              }
            }

            const fallback = await findCachedTileOrParent(
              provider,
              dark,
              coords.z,
              coords.x,
              coords.y
            );
            if (fallback) {
              drawCroppedBlob(fallback.blob, fallback.pz, fallback.px, fallback.py);
              return;
            }

            done(undefined, tile);
          })
          .catch(() => {
            done(undefined, tile);
          });

        return tile;
      },
    });

    const tileLayer = new (OfflineCachedLayer as unknown as new (opts?: L.GridLayerOptions) => L.GridLayer)({
      maxZoom: 18,
      minZoom: 3,
      updateWhenIdle: false,
      keepBuffer: 4,
    });
    tileLayer.addTo(map);
    tileLayerRef.current = tileLayer;

    const vectorRoadsLayer = L.layerGroup().addTo(map);
    vectorRoadsLayerRef.current = vectorRoadsLayer;

    const routeLayer = L.layerGroup().addTo(map);
    routeLayerRef.current = routeLayer;

    const placesLayer = L.layerGroup().addTo(map);
    placesLayerRef.current = placesLayer;

    map.on('dragstart', () => {
      onUserPan();
    });

    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Redraw tiles & São Paulo offline arterial vector skeleton when theme, provider, or connectivity changes
  useEffect(() => {
    tileLayerRef.current?.redraw();

    const vectorLayer = vectorRoadsLayerRef.current;
    if (!vectorLayer) return;
    vectorLayer.clearLayers();

    if (mapProvider === 'offline-vector' || !isOnline) {
      const roadColor = isDark ? 'rgba(56, 189, 248, 0.34)' : 'rgba(29, 99, 237, 0.28)';
      const lines = getSaoPauloVectorPolylines();
      for (const seg of lines) {
        L.polyline(seg, {
          color: roadColor,
          weight: mapProvider === 'offline-vector' ? 3 : 2,
          opacity: mapProvider === 'offline-vector' ? 0.75 : 0.45,
          interactive: false,
        }).addTo(vectorLayer);
      }
    }
  }, [isDark, isOnline, mapProvider]);

  // Smooth continuous directional map orientation (Heading-Up vs North-Up)
  useEffect(() => {
    let delta = heading - prevHeadingRef.current;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    prevHeadingRef.current = heading;
    cumulativeHeadingRotRef.current -= delta;

    const shouldRotateToDirection = followVehicle && headingUp;
    const targetRot = shouldRotateToDirection
      ? cumulativeHeadingRotRef.current
      : Math.round(cumulativeHeadingRotRef.current / 360) * 360;

    if (containerRef.current) {
      containerRef.current.style.transform = `rotate(${targetRot.toFixed(1)}deg)`;
      containerRef.current.style.setProperty('--map-counter-rot', `${(-targetRot).toFixed(1)}deg`);
    }
  }, [heading, followVehicle, headingUp]);

  // Update vehicle marker & follow
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const html = `
      <div style="position:relative;width:46px;height:46px;display:flex;align-items:center;justify-content:center;">
        <div style="position:absolute;inset:2px;border-radius:9999px;background:rgba(47,128,255,0.22);border:1.5px solid rgba(47,128,255,0.6);"></div>
        <div style="transform:rotate(${Math.round(heading)}deg);transition:transform 250ms ease-out;display:flex;align-items:center;justify-content:center;">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L20 20L12 16.2L4 20L12 2Z" fill="#2F80FF" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>
    `;

    const icon = L.divIcon({
      className: '',
      html,
      iconSize: [46, 46],
      iconAnchor: [23, 23],
    });

    if (!vehicleMarkerRef.current) {
      vehicleMarkerRef.current = L.marker([vehiclePos.lat, vehiclePos.lng], {
        icon,
        zIndexOffset: 1000,
      }).addTo(map);
    } else {
      vehicleMarkerRef.current.setLatLng([vehiclePos.lat, vehiclePos.lng]);
      vehicleMarkerRef.current.setIcon(icon);
    }

    if (followVehicle) {
      map.panTo([vehiclePos.lat, vehiclePos.lng], { animate: true, duration: 0.35 });
    }
  }, [vehiclePos.lat, vehiclePos.lng, heading, followVehicle]);

  // Explicit recenter trigger (centers & zooms to street driving level)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || recenterSignal === 0) return;
    map.setView([vehiclePos.lat, vehiclePos.lng], isNavigating ? Math.max(16, defaultZoom) : defaultZoom, {
      animate: true,
    });
  }, [recenterSignal, defaultZoom, isNavigating]);

  // Render search result pins & selected place pin
  useEffect(() => {
    const layer = placesLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();

    const list = [...places];
    if (selectedPlace && !list.some((p) => p.id === selectedPlace.id)) {
      list.push(selectedPlace);
    }

    for (const place of list) {
      const isSelected = selectedPlace?.id === place.id;
      const pinColor = isSelected ? '#10B981' : '#2F80FF';
      const pinSize = isSelected ? 34 : 26;

      const pinHtml = `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%) rotate(var(--map-counter-rot, 0deg));transform-origin:50% 100%;cursor:pointer;">
          <div style="width:${pinSize}px;height:${pinSize}px;border-radius:9999px;background:${pinColor};border:2.5px solid #FFFFFF;box-shadow:0 4px 14px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;">
            <div style="width:8px;height:8px;border-radius:9999px;background:#FFFFFF;"></div>
          </div>
          ${
            isSelected
              ? `<div style="margin-top:4px;padding:2px 8px;border-radius:6px;background:rgba(11,14,20,0.88);color:#fff;font-size:11px;font-weight:600;white-space:nowrap;max-width:180px;overflow:hidden;text-overflow:ellipsis;border:1px solid rgba(255,255,255,0.16);">${place.name}</div>`
              : ''
          }
        </div>
      `;

      const icon = L.divIcon({
        className: '',
        html: pinHtml,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([place.lat, place.lng], {
        icon,
        zIndexOffset: isSelected ? 900 : 500,
      });

      marker.on('click', () => {
        onSelectPlace(place);
      });

      marker.addTo(layer);
    }

    if (selectedPlace && !isNavigating && !activeRoute) {
      map.flyTo([selectedPlace.lat, selectedPlace.lng], defaultZoom, { duration: 0.7 });
    }
  }, [places, selectedPlace, isNavigating, activeRoute, defaultZoom]);

  // Render active route polyline
  useEffect(() => {
    const layer = routeLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    if (!activeRoute || activeRoute.geometry.length < 2) {
      lastFittedRouteIdRef.current = null;
      return;
    }

    L.polyline(activeRoute.geometry, {
      color: isNavigating ? '#10B981' : '#2F80FF',
      weight: 12,
      opacity: 0.24,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(layer);

    const core = L.polyline(activeRoute.geometry, {
      color: isNavigating ? '#10B981' : '#2F80FF',
      weight: 5.5,
      opacity: 0.95,
      dashArray: activeRoute.isOfflineGenerated ? '10 8' : undefined,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(layer);

    if (lastFittedRouteIdRef.current !== activeRoute.id) {
      lastFittedRouteIdRef.current = activeRoute.id;
      map.fitBounds(core.getBounds(), { padding: [70, 70], maxZoom: 16 });
    }
  }, [activeRoute, isNavigating]);

  // Expose zoom helpers via custom events on stage
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onZoomIn = () => mapRef.current?.zoomIn();
    const onZoomOut = () => mapRef.current?.zoomOut();
    el.addEventListener('velocenav-zoom-in', onZoomIn);
    el.addEventListener('velocenav-zoom-out', onZoomOut);
    return () => {
      el.removeEventListener('velocenav-zoom-in', onZoomIn);
      el.removeEventListener('velocenav-zoom-out', onZoomOut);
    };
  }, []);

  return (
    <div
      ref={stageRef}
      id="velocenav-map-root"
      className="h-full w-full relative overflow-hidden z-0 bg-[#EEF2F7] dark:bg-[#0B0E14]"
    >
      <div
        ref={containerRef}
        className="absolute -inset-[28%] w-[156%] h-[156%] transition-transform duration-300 ease-out origin-center"
      />
      <div className="pointer-events-none absolute bottom-1 right-2 z-10 text-[10px] px-1.5 py-0.5 rounded bg-white/70 dark:bg-[#0B0E14]/70 text-slate-600 dark:text-slate-400">
        © OpenStreetMap · CARTO
      </div>
    </div>
  );
};
