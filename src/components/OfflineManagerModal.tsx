import React, { useEffect, useState } from 'react';
import { Check, Download, HardDrive, MapPin, Monitor, Smartphone, X } from 'lucide-react';
import type { DisplayMode, OfflineRegionPack } from '../types/navigation';
import {
  downloadOfflineRegionTiles,
  getCachedRoutes,
  getCachedTileCount,
  getOfflineRegionPacks,
} from '../lib/offlineDb';

interface OfflineManagerModalProps {
  open: boolean;
  onClose: () => void;
  currentPos: { lat: number; lng: number };
  isDark: boolean;
  isOnline: boolean;
  mapProvider: string;
  displayMode: DisplayMode;
  onChangeDisplayMode: (mode: DisplayMode) => void;
}

const PRESET_CITIES = [
  { name: 'São Paulo — Centro & Paulista', lat: -23.561414, lng: -46.655881 },
  { name: 'Rio de Janeiro — Zona Sul & Centro', lat: -22.951916, lng: -43.210487 },
  { name: 'Brasília — Plano Piloto', lat: -15.797515, lng: -47.875267 },
  { name: 'Curitiba — Centro & Barigui', lat: -25.4284, lng: -49.2733 },
];

export const OfflineManagerModal: React.FC<OfflineManagerModalProps> = ({
  open,
  onClose,
  currentPos,
  isDark,
  isOnline,
  mapProvider,
  displayMode,
  onChangeDisplayMode,
}) => {
  const [packs, setPacks] = useState<OfflineRegionPack[]>([]);
  const [tileCount, setTileCount] = useState(0);
  const [cachedRoutesCount, setCachedRoutesCount] = useState(0);
  const [downloadingName, setDownloadingName] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number }>({ done: 0, total: 0 });

  const refreshStats = async () => {
    const [p, tc, rc] = await Promise.all([
      getOfflineRegionPacks(),
      getCachedTileCount(),
      getCachedRoutes(),
    ]);
    setPacks(p);
    setTileCount(tc);
    setCachedRoutesCount(rc.length);
  };

  useEffect(() => {
    if (open) {
      refreshStats();
    }
  }, [open]);

  if (!open) return null;

  const handleDownload = async (name: string, lat: number, lng: number) => {
    if (!isOnline || downloadingName) return;
    setDownloadingName(name);
    setProgress({ done: 0, total: 1 });
    try {
      await downloadOfflineRegionTiles(
        name,
        lat,
        lng,
        isDark,
        (done, total) => {
          setProgress({ done, total });
        },
        mapProvider
      );
      await refreshStats();
    } finally {
      setDownloadingName(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Mapas Offline e Tela
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tileCount} blocos de mapa e {cachedRoutesCount} rotas armazenadas no dispositivo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          {/* Display Mode Selector (Auto / Tesla / Mobile) */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Layout de exibição
            </div>
            <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => onChangeDisplayMode('auto')}
                className={`h-11 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  displayMode === 'auto'
                    ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Automático
              </button>
              <button
                type="button"
                onClick={() => onChangeDisplayMode('tesla')}
                className={`h-11 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  displayMode === 'tesla'
                    ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                Multimídia
              </button>
              <button
                type="button"
                onClick={() => onChangeDisplayMode('mobile')}
                className={`h-11 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  displayMode === 'mobile'
                    ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                Celular
              </button>
            </div>
          </div>

          {/* Current GPS Region Download */}
          <div className="rounded-2xl bg-slate-50 dark:bg-[#0E131D] border border-slate-200 dark:border-white/[0.08] p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#2F80FF]/15 text-[#2F80FF] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  Região atual do veículo
                </div>
                <div className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                  {currentPos.lat.toFixed(4)}, {currentPos.lng.toFixed(4)}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={!isOnline || !!downloadingName}
              onClick={() => handleDownload('Minha Região Atual', currentPos.lat, currentPos.lng)}
              className="h-11 px-4 rounded-xl bg-[#2F80FF] hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              {downloadingName === 'Minha Região Atual'
                ? `${Math.round((progress.done / Math.max(1, progress.total)) * 100)}%`
                : 'Baixar Área'}
            </button>
          </div>

          {/* Preset Corridors */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Pacotes regionais rápidos
            </div>
            <div className="divide-y divide-slate-200 dark:divide-white/[0.06] rounded-2xl border border-slate-200 dark:border-white/[0.08] overflow-hidden">
              {PRESET_CITIES.map((city) => {
                const downloaded = packs.some((p) => p.name === city.name);
                const isBusy = downloadingName === city.name;
                return (
                  <div
                    key={city.name}
                    className="px-4 py-3 bg-white dark:bg-[#0E131D] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <HardDrive className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                        {city.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!isOnline || !!downloadingName}
                      onClick={() => handleDownload(city.name, city.lat, city.lng)}
                      className={`h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                        downloaded
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-white hover:bg-slate-200 dark:hover:bg-white/20 disabled:opacity-45'
                      }`}
                    >
                      {downloaded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Salvo
                        </>
                      ) : isBusy ? (
                        `${Math.round((progress.done / Math.max(1, progress.total)) * 100)}%`
                      ) : (
                        'Baixar'
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
            {!isOnline && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Conecte-se à internet para baixar novos pacotes. Os mapas já salvos continuam funcionando offline.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
