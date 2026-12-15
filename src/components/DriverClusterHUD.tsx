import React from 'react';
import {
  BatteryCharging,
  Navigation,
  Play,
  Square,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Home,
  Briefcase,
  Star,
  HardDriveDownload,
  SlidersHorizontal,
  Sun,
  Moon,
} from 'lucide-react';
import type { ComputedRoute, PlaceResult, RouteStep } from '../types/navigation';
import { formatDistancePt, formatDurationPt, formatEtaTime } from '../lib/voiceEngine';
import { ManeuverIcon } from './ManeuverIcon';

interface DriverClusterHUDProps {
  speedKmh: number;
  isNavigating: boolean;
  isSimulating: boolean;
  activeRoute: ComputedRoute | null;
  currentStep: RouteStep | null;
  distanceToNextStep: number;
  remainingDistanceMeters: number;
  remainingDurationSeconds: number;
  isOnline: boolean;
  isMuted: boolean;
  isDark: boolean;
  batteryPct: number | null;
  savedPlaces: PlaceResult[];
  motionSpeed: 1 | 2 | 4;
  onCycleMotionSpeed: () => void;
  onToggleMute: () => void;
  onToggleTheme: () => void;
  onStartNavigation: () => void;
  onToggleSimulate: () => void;
  onStopRoute: () => void;
  onSelectSavedPlace: (place: PlaceResult) => void;
  onOpenOfflineManager: () => void;
  onOpenAdminPanel: () => void;
}

export const DriverClusterHUD: React.FC<DriverClusterHUDProps> = ({
  speedKmh,
  isNavigating,
  isSimulating,
  activeRoute,
  currentStep,
  distanceToNextStep,
  remainingDistanceMeters,
  remainingDurationSeconds,
  isOnline,
  isMuted,
  isDark,
  batteryPct,
  savedPlaces,
  motionSpeed,
  onCycleMotionSpeed,
  onToggleMute,
  onToggleTheme,
  onStartNavigation,
  onToggleSimulate,
  onStopRoute,
  onSelectSavedPlace,
  onOpenOfflineManager,
  onOpenAdminPanel,
}) => {
  const nowStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const homePlace = savedPlaces.find((p) => p.favoriteSlot === 'home');
  const workPlace = savedPlaces.find((p) => p.favoriteSlot === 'work');
  const favorites = savedPlaces.filter((p) => p.isFavorite).slice(0, 4);

  const gearActive = isNavigating || speedKmh > 0 ? 'D' : 'P';

  // Turn trajectory curve offset for lane visualizer
  const turnCurveOffset =
    currentStep?.maneuverKey.includes('left')
      ? -44
      : currentStep?.maneuverKey.includes('right')
        ? 44
        : 0;

  return (
    <aside className="flex flex-col justify-between h-full w-full bg-white dark:bg-[#0E131D] border-r border-slate-200 dark:border-white/[0.08] select-none overflow-hidden">
      {/* Top Instrument Status Bar */}
      <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.06]">
        <div className="flex items-center gap-3">
          <span className="font-mono-tabular text-sm font-semibold text-slate-900 dark:text-white">
            {nowStr}
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-500" />
                Online
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-500" />
                Offline
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono-tabular text-slate-600 dark:text-slate-300">
          {batteryPct !== null && (
            <span className="flex items-center gap-1">
              <BatteryCharging className="w-3.5 h-3.5 text-emerald-500" />
              {batteryPct}%
            </span>
          )}
          <div className="flex items-center gap-1 text-[11px] font-semibold tracking-wider">
            {(['P', 'R', 'N', 'D'] as const).map((g) => (
              <span
                key={g}
                className={
                  gearActive === g
                    ? 'px-1.5 py-0.5 rounded bg-slate-900 text-white dark:bg-white dark:text-[#0B0E14]'
                    : 'px-1 text-slate-400 dark:text-slate-600'
                }
              >
                {g}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Main Digital Speedometer + Lane Guidance Cluster */}
      <div className="flex-1 flex flex-col justify-between px-5 py-4 overflow-y-auto gap-4">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Velocidade atual
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="font-display font-mono-tabular text-6xl font-bold tracking-tight text-slate-900 dark:text-white leading-none">
                {Math.round(speedKmh)}
              </span>
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                km/h
              </span>
            </div>
          </div>

          {activeRoute && (
            <div className="text-right">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Chegada prevista
              </div>
              <div className="font-mono-tabular text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {formatEtaTime(remainingDurationSeconds)}
              </div>
              <div className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {formatDistancePt(remainingDistanceMeters)} · {formatDurationPt(remainingDurationSeconds)}
              </div>
            </div>
          )}
        </div>

        {/* Tesla-Inspired 3D Perspective Lane & Vehicle Canvas */}
        <div className="relative rounded-2xl bg-slate-100/90 dark:bg-[#131926] border border-slate-200/80 dark:border-white/[0.06] h-48 overflow-hidden flex items-center justify-center">
          <svg
            viewBox="0 0 320 190"
            className="w-full h-full"
            aria-label="Visualização de faixa e trajetória do veículo"
          >
            <defs>
              <linearGradient id="laneFade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isDark ? '#131926' : '#F1F5F9'} stopOpacity="1" />
                <stop offset="100%" stopColor={isDark ? '#131926' : '#F1F5F9'} stopOpacity="0" />
              </linearGradient>
              <linearGradient id="pathGlow" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#2F80FF" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0.85" />
              </linearGradient>
            </defs>

            {/* Perspective Road Lanes */}
            <line
              x1="125"
              y1="14"
              x2="42"
              y2="188"
              stroke={isDark ? 'rgba(148,163,184,0.22)' : 'rgba(100,116,139,0.28)'}
              strokeWidth="2"
            />
            <line
              x1="195"
              y1="14"
              x2="278"
              y2="188"
              stroke={isDark ? 'rgba(148,163,184,0.22)' : 'rgba(100,116,139,0.28)'}
              strokeWidth="2"
            />
            <line
              x1="160"
              y1="16"
              x2="160"
              y2="188"
              stroke={isDark ? 'rgba(148,163,184,0.16)' : 'rgba(100,116,139,0.22)'}
              strokeWidth="2"
              strokeDasharray="10 12"
            />

            {/* Active Trajectory Ribbon */}
            {activeRoute && (
              <path
                d={`M 160 132 Q 160 72 ${160 + turnCurveOffset} 24`}
                fill="none"
                stroke="url(#pathGlow)"
                strokeWidth="12"
                strokeLinecap="round"
                opacity={isNavigating ? 0.92 : 0.45}
              />
            )}

            {/* Horizon Fade */}
            <rect x="0" y="0" width="320" height="44" fill="url(#laneFade)" />

            {/* Top-Down Automotive Vehicle Silhouette */}
            <g transform="translate(160, 138)">
              <rect
                x="-19"
                y="-30"
                width="38"
                height="62"
                rx="12"
                fill={isDark ? '#E2E8F0' : '#1E293B'}
              />
              <path
                d="M -13 -14 L 13 -14 L 11 4 L -11 4 Z"
                fill={isDark ? '#0F172A' : '#64748B'}
              />
              <path
                d="M -11 10 L 11 10 L 12 22 L -12 22 Z"
                fill={isDark ? '#0F172A' : '#64748B'}
              />
              {/* Headlight beams when navigating */}
              {isNavigating && (
                <>
                  <polygon
                    points="-13,-30 -6,-30 -24,-66 -32,-66"
                    fill="#2F80FF"
                    opacity="0.16"
                  />
                  <polygon
                    points="6,-30 13,-30 32,-66 24,-66"
                    fill="#2F80FF"
                    opacity="0.16"
                  />
                </>
              )}
            </g>
          </svg>

          <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span>{isNavigating ? 'Guia de faixa ativo' : 'Modo prontidão'}</span>
            {activeRoute?.isOfflineGenerated && (
              <span className="text-amber-600 dark:text-amber-400">Corredor Offline</span>
            )}
          </div>
        </div>

        {/* Active Maneuver Instruction Card OR Quick Access Destinations */}
        {activeRoute && currentStep ? (
          <div className="rounded-2xl bg-[#10B981]/10 dark:bg-[#10B981]/12 border border-[#10B981]/30 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <ManeuverIcon maneuverKey={currentStep.maneuverKey} className="w-7 h-7" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                  {formatDistancePt(distanceToNextStep)}
                </div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug mt-0.5">
                  {currentStep.instruction}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {!isNavigating ? (
                <>
                  <button
                    type="button"
                    onClick={onStartNavigation}
                    className="flex-1 h-11 px-3 rounded-xl font-semibold text-xs bg-emerald-600 text-white hover:bg-emerald-500 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Iniciar Navegação</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleSimulate}
                    className="h-11 px-3 rounded-xl font-semibold text-xs bg-slate-900 text-white dark:bg-white dark:text-slate-950 hover:opacity-90 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Em Movimento</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onToggleSimulate}
                    className={`flex-1 h-11 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      isSimulating
                        ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                        : 'bg-emerald-600 text-white hover:bg-emerald-500'
                    }`}
                  >
                    {isSimulating ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isSimulating ? 'Pausar Movimento' : 'Mover Veículo'}</span>
                  </button>
                  {isSimulating && (
                    <button
                      type="button"
                      onClick={onCycleMotionSpeed}
                      aria-label="Alterar ritmo do movimento"
                      className="h-11 px-2.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-mono-tabular text-xs font-bold whitespace-nowrap"
                    >
                      {motionSpeed}x
                    </button>
                  )}
                </>
              )}
              <button
                type="button"
                onClick={onStopRoute}
                className="h-11 px-3.5 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Encerrar
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Atalhos de destino</span>
              <span>Offline pronto</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onSelectSavedPlace(
                    homePlace || {
                      id: 'seed-sp-paulista',
                      name: 'Avenida Paulista, 1578',
                      address: 'Bela Vista, São Paulo - SP',
                      lat: -23.561414,
                      lng: -46.655881,
                      category: 'casa',
                    }
                  )
                }
                className="h-12 px-3 rounded-xl bg-slate-100 dark:bg-[#161D2B] hover:bg-slate-200/80 dark:hover:bg-[#1E2738] border border-slate-200/80 dark:border-white/[0.06] flex items-center gap-2.5 text-left transition-colors"
              >
                <Home className="w-4 h-4 text-[#2F80FF] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {homePlace ? homePlace.name : 'Av. Paulista'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {homePlace ? 'Casa' : 'Destino rápido'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  onSelectSavedPlace(
                    workPlace || {
                      id: 'seed-sp-ibirapuera',
                      name: 'Parque Ibirapuera',
                      address: 'Vila Mariana, São Paulo - SP',
                      lat: -23.587416,
                      lng: -46.657634,
                      category: 'parque',
                    }
                  )
                }
                className="h-12 px-3 rounded-xl bg-slate-100 dark:bg-[#161D2B] hover:bg-slate-200/80 dark:hover:bg-[#1E2738] border border-slate-200/80 dark:border-white/[0.06] flex items-center gap-2.5 text-left transition-colors"
              >
                <Briefcase className="w-4 h-4 text-emerald-500 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {workPlace ? workPlace.name : 'Ibirapuera'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {workPlace ? 'Trabalho' : 'Destino rápido'}
                  </div>
                </div>
              </button>
            </div>

            {favorites.length > 0 && (
              <div className="space-y-1 pt-1">
                {favorites.map((fav) => (
                  <button
                    key={fav.id}
                    type="button"
                    onClick={() => onSelectSavedPlace(fav)}
                    className="w-full h-11 px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.05] flex items-center gap-2.5 text-left transition-colors"
                  >
                    <Star className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate flex-1">
                      {fav.name}
                    </span>
                    <Navigation className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Multimedia Dock Controls */}
      <div className="px-4 py-3 border-t border-slate-200/80 dark:border-white/[0.06] bg-slate-50 dark:bg-[#0B0F17] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Ativar voz' : 'Silenciar voz'}
          className="h-11 px-3 rounded-xl bg-white dark:bg-[#161D2B] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E2738] flex items-center gap-2 text-xs font-medium transition-colors whitespace-nowrap"
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-[#2F80FF]" />}
          <span>{isMuted ? 'Mudo' : 'Voz ativa'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenOfflineManager}
          className="h-11 px-3 rounded-xl bg-white dark:bg-[#161D2B] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E2738] flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap"
        >
          <HardDriveDownload className="w-4 h-4 text-emerald-500" />
          <span>Offline</span>
        </button>

        <button
          type="button"
          onClick={onOpenAdminPanel}
          aria-label="Abrir painel administrativo de APIs e mapa"
          className="h-11 px-3 rounded-xl bg-white dark:bg-[#161D2B] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E2738] flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#2F80FF]" />
          <span>Admin</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
          className="h-11 w-11 rounded-xl bg-white dark:bg-[#161D2B] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E2738] flex items-center justify-center transition-colors shrink-0"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
        </button>
      </div>
    </aside>
  );
};
