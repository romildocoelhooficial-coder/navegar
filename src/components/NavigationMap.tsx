import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { ComputedRoute, MapProviderId, PlaceResult } from '../types/navigation';
import { getCachedTileBlob, getTileKeyAndUrl, putCachedTileBlob } from '../lib/offlineDb';

interface NavigationMapProps {
  vehiclePos: { lat: number; lng: number };
  heading: number;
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

  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.09)' : 'rgba(15, 23, 42, 0.08)';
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

  ctx.strokeStyle = isDark ? 'rgba(47, 128, 255, 0.16)' : 'rgba(29, 99, 237, 0.14)';
  ctx.strokeRect(0.5, 0.5, size - 1, size - 1);

  ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(71, 85, 105, 0.38)';
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.fillText(`${label} Z${coords.z}`, 10, 18);
}

export const NavigationMap: React.FC<NavigationMapProps> = ({
  vehiclePos,
  heading,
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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.GridLayer | null>(null);
  const vehicleMarkerRef = useRef<L.Marker | null>(null);
  const placesLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const isDarkRef = useRef(isDark);
  const isOnlineRef = useRef(isOnline);
  const mapProviderRef = useRef<MapProviderId>(mapProvider);
  const lastFittedRouteIdRef = useRef<string | null>(null);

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
      attributionControl: true,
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

        if (!url) {
          done(undefined, tile);
          return tile;
        }

        const drawBlob = (blob: Blob) => {
          const objUrl = URL.createObjectURL(blob);
          const img = new Image();
          img.onload = () => {
            ctx.clearRect(0, 0, size.x, size.y);
            ctx.drawImage(img, 0, 0, size.x, size.y);
            URL.revokeObjectURL(objUrl);
            done(undefined, tile);
          };
          img.onerror = () => {
            URL.revokeObjectURL(objUrl);
            done(undefined, tile);
          };
          img.src = objUrl;
        };

        getCachedTileBlob(key)
          .then(async (cached) => {
            if (cached) {
              drawBlob(cached);
              return;
            }
            if (!isOnlineRef.current && !navigator.onLine) {
              done(undefined, tile);
              return;
            }
            try {
              const res = await fetch(url, { mode: 'cors' });
              if (!res.ok) {
                done(undefined, tile);
                return;
              }
              const blob = await res.blob();
              putCachedTileBlob(key, blob);
              drawBlob(blob);
            } catch {
              done(undefined, tile);
            }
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

  // Redraw tiles when Dark/Light theme, map provider, or online status changes
  useEffect(() => {
    tileLayerRef.current?.redraw();
  }, [isDark, isOnline, mapProvider]);

  // Update vehicle marker & follow
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const html = `
      <div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;">
        <div style="position:absolute;inset:2px;border-radius:9999px;background:rgba(47,128,255,0.20);border:1.5px solid rgba(47,128,255,0.55);"></div>
        <div style="transform:rotate(${Math.round(heading)}deg);transition:transform 250ms ease-out;display:flex;align-items:center;justify-content:center;">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L20 20L12 16.2L4 20L12 2Z" fill="#2F80FF" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>
    `;

    const icon = L.divIcon({
      className: '',
      html,
      iconSize: [44, 44],
      iconAnchor: [22, 22],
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
      map.panTo([vehiclePos.lat, vehiclePos.lng], { animate: true, duration: 0.4 });
    }
  }, [vehiclePos.lat, vehiclePos.lng, heading, followVehicle]);

  // Explicit recenter trigger
  useEffect(() => {
    const map = mapRef.current;
    if (!map || recenterSignal === 0) return;
    map.setView([vehiclePos.lat, vehiclePos.lng], isNavigating ? Math.max(16, defaultZoom) : defaultZoom, {
      animate: true,
    });
  }, [recenterSignal, defaultZoom]);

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
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);cursor:pointer;">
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

  // Expose zoom helpers via custom events on container
  useEffect(() => {
    const el = containerRef.current;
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

  return <div ref={containerRef} id="velocenav-map-root" className="h-full w-full relative z-0" />;
};
