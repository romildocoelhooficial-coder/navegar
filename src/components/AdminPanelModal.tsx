import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Globe,
  Layers,
  Map as MapIcon,
  Navigation,
  RefreshCw,
  Satellite,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AIProviderId,
  AIProviderOption,
  AdminConfig,
  MapProviderId,
  MapProviderOption,
  RoutingEngineId,
} from '../types/navigation';
import { clearCachedTiles, getCachedTileCount } from '../lib/offlineDb';

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  config: AdminConfig;
  aiProviders: AIProviderOption[];
  mapProviders: MapProviderOption[];
  isOnline: boolean;
  isSaving: boolean;
  onSaveConfig: (next: AdminConfig) => Promise<void>;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  open,
  onClose,
  config,
  aiProviders,
  mapProviders,
  isOnline,
  isSaving,
  onSaveConfig,
}) => {
  const [tab, setTab] = useState<'ai' | 'map'>('ai');
  const [draft, setDraft] = useState<AdminConfig>(config);
  const [tileCount, setTileCount] = useState<number>(0);
  const [clearedNotice, setClearedNotice] = useState<boolean>(false);

  useEffect(() => {
    setDraft(config);
  }, [config, open]);

  useEffect(() => {
    if (open) {
      setClearedNotice(false);
      getCachedTileCount().then(setTileCount);
    }
  }, [open]);

  if (!open) return null;

  const selectedAIProvider = aiProviders.find((p) => p.id === draft.aiProvider);

  const handleSelectProvider = (provider: AIProviderOption) => {
    setDraft((prev) => ({
      ...prev,
      aiProvider: provider.id,
      aiModel: provider.models[0] || prev.aiModel,
    }));
  };

  const handleClearTiles = async () => {
    await clearCachedTiles();
    const count = await getCachedTileCount();
    setTileCount(count);
    setClearedNotice(true);
  };

  const handleApply = async () => {
    await onSaveConfig(draft);
    onClose();
  };

  const renderMapIcon = (id: MapProviderId) => {
    switch (id) {
      case 'satellite':
        return <Satellite className="w-5 h-5" />;
      case 'terrain':
        return <Layers className="w-5 h-5" />;
      case 'osm':
        return <Globe className="w-5 h-5" />;
      case 'offline-vector':
        return <Navigation className="w-5 h-5" />;
      case 'carto':
      default:
        return <MapIcon className="w-5 h-5" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Administração de APIs e Mapa
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Migre provedores de IA, escolha o motor de mapa e configure o roteamento
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel administrativo"
            className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.06]">
            <button
              type="button"
              onClick={() => setTab('ai')}
              className={`h-11 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                tab === 'ai'
                  ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Cpu className="w-4 h-4 text-[#2F80FF]" />
              <span>Provedores de IA ({selectedAIProvider?.name || draft.aiProvider})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('map')}
              className={`h-11 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                tab === 'map'
                  ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MapIcon className="w-4 h-4 text-emerald-500" />
              <span>Opções de Mapa e Rotas</span>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {tab === 'ai' ? (
            <>
              {/* AI Provider Selector Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {aiProviders.map((provider) => {
                  const isActive = draft.aiProvider === provider.id;
                  return (
                    <button
                      key={provider.id}
                      type="button"
                      onClick={() => handleSelectProvider(provider)}
                      className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2.5 ${
                        isActive
                          ? 'bg-[#2F80FF]/10 border-[#2F80FF] dark:bg-[#2F80FF]/15'
                          : 'bg-slate-50 dark:bg-[#0E131D] border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {provider.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {provider.vendor} · {provider.models[0]}
                          </div>
                        </div>
                        {provider.configured ? (
                          <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Pronto
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 shrink-0">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            Secret
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {provider.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Active Model Selector & Routing Options */}
              {selectedAIProvider && (
                <div className="rounded-2xl bg-slate-50 dark:bg-[#0E131D] border border-slate-200 dark:border-white/[0.08] p-4 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <label
                        htmlFor="admin-ai-model"
                        className="text-xs font-semibold text-slate-800 dark:text-slate-200 block"
                      >
                        Modelo ativo para {selectedAIProvider.name}
                      </label>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {selectedAIProvider.configured
                          ? 'Chave configurada com segurança no servidor'
                          : 'Adicione a variável correspondente em Settings > Secrets para ativar este provedor'}
                      </span>
                    </div>

                    <select
                      id="admin-ai-model"
                      value={draft.aiModel}
                      onChange={(e) => setDraft((prev) => ({ ...prev, aiModel: e.target.value }))}
                      className="h-11 px-3 rounded-xl bg-white dark:bg-[#161D2B] border border-slate-200 dark:border-white/10 text-xs font-mono-tabular text-slate-900 dark:text-white focus:outline-none"
                    >
                      {selectedAIProvider.models.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="border-t border-slate-200 dark:border-white/[0.06] pt-3 space-y-3">
                    <label className="flex items-center justify-between gap-4 cursor-pointer">
                      <div>
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          Fallback automático para Gemini
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Se o provedor escolhido estiver sem secret ou indisponível, usa Gemini sem interromper o motorista
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={draft.autoFallbackToGemini}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, autoFallbackToGemini: e.target.checked }))
                        }
                        className="w-5 h-5 accent-[#2F80FF] shrink-0"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-4 cursor-pointer">
                      <div>
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          Enriquecer buscas com Google Maps Grounding
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Mantém links oficiais e avaliações do Google Maps mesmo ao usar Grok, DeepSeek ou Claude
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={draft.enableMapsGrounding}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, enableMapsGrounding: e.target.checked }))
                        }
                        className="w-5 h-5 accent-[#2F80FF] shrink-0"
                      />
                    </label>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Map Layer Selection */}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Camada visual do mapa
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {mapProviders.map((mp) => {
                    const isActive = draft.mapProvider === mp.id;
                    return (
                      <button
                        key={mp.id}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, mapProvider: mp.id }))}
                        className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                          isActive
                            ? 'bg-emerald-500/10 border-emerald-500 dark:bg-emerald-500/15'
                            : 'bg-slate-50 dark:bg-[#0E131D] border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isActive
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {renderMapIcon(mp.id)}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {mp.name}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                            {mp.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Routing Engine & Default Cruise Zoom */}
              <div className="rounded-2xl bg-slate-50 dark:bg-[#0E131D] border border-slate-200 dark:border-white/[0.08] p-4 space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Motor de cálculo de rotas
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'osrm', label: 'Rodoviário Online (OSRM + Valhalla)' },
                        { id: 'offline-corridor', label: 'Rede Viária Offline (São Paulo)' },
                      ] as Array<{ id: RoutingEngineId; label: string }>
                    ).map((eng) => (
                      <button
                        key={eng.id}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, routingEngine: eng.id }))}
                        className={`h-11 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                          draft.routingEngine === eng.id
                            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 border-transparent'
                            : 'bg-white dark:bg-[#161D2B] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {eng.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-white/[0.06]">
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Zoom padrão de navegação
                    </div>
                    <div className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                      Nível {draft.defaultZoom} (12 = cidade · 17 = quarteirão)
                    </div>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={17}
                    step={1}
                    value={draft.defaultZoom}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, defaultZoom: Number(e.target.value) }))
                    }
                    className="w-36 accent-[#2F80FF]"
                  />
                </div>

                <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-white/[0.06]">
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Cache local de blocos de mapa
                    </div>
                    <div className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                      {clearedNotice
                        ? 'Cache limpo com sucesso.'
                        : `${tileCount} blocos armazenados no IndexedDB`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearTiles}
                    className="h-10 px-3 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpar Cache</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0B0F17] flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {isOnline ? 'Sincroniza com o servidor e PWA local' : 'Modo offline — salvo localmente no dispositivo'}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-white/10"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleApply}
              className="h-11 px-5 rounded-xl bg-[#2F80FF] hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
            >
              {isSaving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>Aplicar Configurações</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
