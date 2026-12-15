import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  HardDrive,
  MapPin,
  Monitor,
  Smartphone,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import type { DisplayMode, OfflineRegionPack } from '../types/navigation';
import {
  clearCachedTiles,
  downloadOfflineRegionTiles,
  getAllCachedPlaces,
  getCachedRoutes,
  getCachedTileStats,
  getOfflineRegionPacks,
  OFFLINE_REGION_PRESETS,
  type OfflineRegionPreset,
} from '../lib/offlineDb';

interface OfflineManagerModalProps {
  open: boolean;
  onClose: () => void;
  currentPos: { lat: number; lng: number };
  isDark: boolean;
  isOnline: boolean;
  hasPhysicalNetwork: boolean;
  forceOfflineMode: boolean;
  onToggleForceOffline: (value: boolean) => void;
  mapProvider: string;
  displayMode: DisplayMode;
  onChangeDisplayMode: (mode: DisplayMode) => void;
  onOfflineDataUpdated?: () => void;
}

export const OfflineManagerModal: React.FC<OfflineManagerModalProps> = ({
  open,
  onClose,
  currentPos,
  isDark,
  isOnline,
  hasPhysicalNetwork,
  forceOfflineMode,
  onToggleForceOffline,
  mapProvider,
  displayMode,
  onChangeDisplayMode,
  onOfflineDataUpdated,
}) => {
  const [packs, setPacks] = useState<OfflineRegionPack[]>([]);
  const [tileCount, setTileCount] = useState(0);
  const [approxMb, setApproxMb] = useState(0);
  const [cachedRoutesCount, setCachedRoutesCount] = useState(0);
  const [cachedPlacesCount, setCachedPlacesCount] = useState(0);
  const [includeBothThemes, setIncludeBothThemes] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
    saved: number;
    bytes: number;
  }>({ done: 0, total: 0, saved: 0, bytes: 0 });

  const refreshStats = async () => {
    const [p, stats, rc, pl] = await Promise.all([
      getOfflineRegionPacks(),
      getCachedTileStats(),
      getCachedRoutes(),
      getAllCachedPlaces(),
    ]);
    setPacks(p);
    setTileCount(stats.tileCount);
    setApproxMb(stats.approxMb);
    setCachedRoutesCount(rc.length);
    setCachedPlacesCount(pl.length);
  };

  useEffect(() => {
    if (open) {
      setDownloadError(null);
      refreshStats();
    }
  }, [open]);

  if (!open) return null;

  const spPresets = OFFLINE_REGION_PRESETS.filter((p) => p.id.startsWith('sp-'));
  const otherPresets = OFFLINE_REGION_PRESETS.filter((p) => !p.id.startsWith('sp-'));
  const canDownloadNow = hasPhysicalNetwork && !downloadingId;

  const handleDownloadPreset = async (preset: OfflineRegionPreset) => {
    if (!hasPhysicalNetwork || downloadingId) return;
    setDownloadingId(preset.id);
    setDownloadError(null);
    setProgress({ done: 0, total: 1, saved: 0, bytes: 0 });
    try {
      await downloadOfflineRegionTiles({
        preset,
        name: preset.name,
        subtitle: preset.subtitle,
        lat: preset.lat,
        lng: preset.lng,
        isDark,
        mapProvider,
        includeBothThemes,
        onProgress: (stats) => setProgress(stats),
      });
      await refreshStats();
      onOfflineDataUpdated?.();
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Falha ao baixar blocos de mapa offline.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadCurrentArea = async () => {
    if (!hasPhysicalNetwork || downloadingId) return;
    const id = 'current-gps-area';
    setDownloadingId(id);
    setDownloadError(null);
    setProgress({ done: 0, total: 1, saved: 0, bytes: 0 });
    try {
      await downloadOfflineRegionTiles({
        name: 'Minha Região Atual',
        subtitle: 'Área ao redor da posição atual do veículo',
        lat: currentPos.lat,
        lng: currentPos.lng,
        isDark,
        mapProvider,
        includeBothThemes,
        onProgress: (stats) => setProgress(stats),
      });
      await refreshStats();
      onOfflineDataUpdated?.();
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Falha ao baixar área atual.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleClearCache = async () => {
    if (downloadingId) return;
    await clearCachedTiles();
    await refreshStats();
    onOfflineDataUpdated?.();
  };

  const renderPresetRow = (preset: OfflineRegionPreset, emphasize = false) => {
    const savedPack = packs.find((p) => p.id === preset.id || p.name === preset.name);
    const isBusy = downloadingId === preset.id;
    const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

    return (
      <div
        key={preset.id}
        className={`px-4 py-3.5 flex flex-col gap-2 ${
          emphasize ? 'bg-[#2F80FF]/[0.04] dark:bg-[#2F80FF]/[0.07]' : 'bg-white dark:bg-[#0E131D]'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <HardDrive
              className={`w-4 h-4 mt-0.5 shrink-0 ${
                savedPack ? 'text-emerald-500' : emphasize ? 'text-[#2F80FF]' : 'text-slate-400'
              }`}
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {preset.name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                {savedPack
                  ? `${savedPack.tileCount} blocos salvos${
                      savedPack.sizeBytes
                        ? ` · ${(savedPack.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
                        : ''
                    } · Pronto 100% offline`
                  : preset.subtitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!canDownloadNow}
            onClick={() => handleDownloadPreset(preset)}
            className={`h-10 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              isBusy
                ? 'bg-[#2F80FF] text-white'
                : savedPack
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25'
                  : emphasize
                    ? 'bg-[#2F80FF] hover:bg-blue-500 text-white disabled:opacity-45'
                    : 'bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-white hover:bg-slate-200 dark:hover:bg-white/20 disabled:opacity-45'
            }`}
          >
            {isBusy ? (
              <span>{pct}%</span>
            ) : savedPack ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Atualizar</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Baixar</span>
              </>
            )}
          </button>
        </div>

        {isBusy && (
          <div className="space-y-1">
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#2F80FF] transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>
                {progress.done}/{progress.total} blocos ({progress.saved} gravados)
              </span>
              <span>{(progress.bytes / (1024 * 1024)).toFixed(1)} MB</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Mapas Offline e Tela
            </h2>
            <p className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
              {tileCount} blocos ({approxMb} MB) · {cachedPlacesCount} locais · {cachedRoutesCount} rotas salvas
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {/* 100% Offline Lock Switch */}
          <div className="rounded-2xl bg-slate-50 dark:bg-[#0E131D] border border-slate-200 dark:border-white/[0.08] p-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  !isOnline
                    ? 'bg-amber-500/20 text-amber-500'
                    : 'bg-emerald-500/15 text-emerald-500'
                }`}
              >
                <WifiOff className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Operar 100% Offline (Sem Internet)
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                  Usa exclusivamente mapas salvos, base local de São Paulo, grafo de avenidas e voz embarcada sem tráfego de dados.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={forceOfflineMode}
              onClick={() => onToggleForceOffline(!forceOfflineMode)}
              className={`h-8 w-14 rounded-full p-1 transition-colors shrink-0 flex items-center ${
                forceOfflineMode ? 'bg-amber-500 justify-end' : 'bg-slate-300 dark:bg-white/15 justify-start'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-white shadow-sm" />
            </button>
          </div>

          {downloadError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-2.5 text-xs text-rose-600 dark:text-rose-400">
              {downloadError}
            </div>
          )}

          {/* Featured São Paulo Map Packs */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Mapas de São Paulo (Estado e Capital)
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Baixe o Estado de São Paulo inteiro (Interior, Litoral e Rodovias) ou a Capital em alta definição offline
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeBothThemes}
                onChange={(e) => setIncludeBothThemes(e.target.checked)}
                className="w-4 h-4 accent-[#2F80FF]"
              />
              <span>Incluir temas Claro e Noturno (para alternar dia/noite offline)</span>
            </label>

            <div className="divide-y divide-slate-200 dark:divide-white/[0.06] rounded-2xl border border-[#2F80FF]/35 overflow-hidden">
              {spPresets.map((preset) => renderPresetRow(preset, true))}
            </div>
          </div>

          {/* Current GPS Region Download */}
          <div className="rounded-2xl bg-slate-50 dark:bg-[#0E131D] border border-slate-200 dark:border-white/[0.08] p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#2F80FF]/15 text-[#2F80FF] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  Região atual do veículo
                </div>
                <div className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                  {currentPos.lat.toFixed(4)}, {currentPos.lng.toFixed(4)}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={!canDownloadNow}
              onClick={handleDownloadCurrentArea}
              className="h-10 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 disabled:opacity-45 text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {downloadingId === 'current-gps-area'
                ? `${Math.round((progress.done / Math.max(1, progress.total)) * 100)}%`
                : 'Baixar Área'}
            </button>
          </div>

          {/* Other Brazilian Capitals */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Outras capitais disponíveis
            </div>
            <div className="divide-y divide-slate-200 dark:divide-white/[0.06] rounded-2xl border border-slate-200 dark:border-white/[0.08] overflow-hidden">
              {otherPresets.map((preset) => renderPresetRow(preset, false))}
            </div>
            {!hasPhysicalNetwork && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Sem conexão com a internet para novos downloads. Todo o conteúdo salvo acima já opera 100% offline.
              </p>
            )}
          </div>

          {/* Display Mode Selector (Auto / Tesla / Mobile) */}
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/[0.08]">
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

          {tileCount > 0 && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/[0.08]">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Gerenciar armazenamento do dispositivo
              </span>
              <button
                type="button"
                disabled={!!downloadingId}
                onClick={handleClearCache}
                className="h-10 px-3 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar Mapas ({approxMb} MB)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
