/**
 * Kart 3D GP - Arcade Chrome In-Race HUD
 * Inspired by classic golden metallic TIME / LAP telemetry, large metallic rank badge,
 * crystal held-item frame, start-of-race "¡YA!" banner, and 32x32 TPL standings.
 */

import React, { useEffect, useState } from 'react';
import { DriverPlugin, EngineCC, LevelConfig, RaceProgress, TruckConfig, WeatherState, WeatherType } from '../game/types';
import { WEATHER_PRESETS } from '../game/weather';
import { TPLPortrait } from './TPLPortrait';
import { TrackMinimap } from './TrackMinimap';
import { ChevronDown, ChevronUp, MapPin, Gauge, Wind, Thermometer, Flag, Sparkles } from 'lucide-react';

interface GameHUDProps {
  level: LevelConfig;
  truck: TruckConfig;
  driver: DriverPlugin;
  weather: WeatherState;
  raceProgress?: RaceProgress;
  engineCC?: EngineCC;
  rtxEnabled?: boolean;
  targetFps?: number;
  currentFps?: number;
  speedKmh: number;
  currentDistMeters: number;
  totalDistMeters: number;
  onPauseToggle: () => void;
  onWeatherChange?: (weather: WeatherState) => void;
  onToggleRTX?: () => void;
  onChangeTargetFps?: (fps: number) => void;
}

function formatRaceTime(ms: number): string {
  const totalSec = Math.max(0, ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const hundredths = Math.floor((ms % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  level,
  truck,
  driver,
  weather,
  raceProgress,
  engineCC = '150cc',
  rtxEnabled = true,
  targetFps = 120,
  currentFps = 120,
  speedKmh,
  currentDistMeters,
  totalDistMeters,
  onPauseToggle,
  onWeatherChange,
  onToggleRTX,
  onChangeTargetFps,
}) => {
  const [isDockCollapsed, setIsDockCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [showGoBanner, setShowGoBanner] = useState<boolean>(true);
  const [lapBanner, setLapBanner] = useState<string | null>(null);

  useEffect(() => {
    const start = performance.now();
    const timer = window.setInterval(() => {
      setElapsedMs(performance.now() - start);
    }, 100);
    const goTimer = window.setTimeout(() => {
      setShowGoBanner(false);
    }, 1700);
    return () => {
      clearInterval(timer);
      clearTimeout(goTimer);
    };
  }, [level.id, engineCC]);

  useEffect(() => {
    const lap = raceProgress?.lap || 1;
    const total = raceProgress?.totalLaps || 3;
    if (lap <= 1) {
      setLapBanner(null);
      return;
    }
    setLapBanner(lap >= total ? `¡ÚLTIMA VUELTA ${lap}/${total}!` : `¡VUELTA ${lap}/${total}!`);
    const t = window.setTimeout(() => setLapBanner(null), 1900);
    return () => clearTimeout(t);
  }, [raceProgress?.lap, raceProgress?.totalLaps]);

  const posNum = raceProgress ? raceProgress.position : 1;
  const posOrdinal = posNum === 1 ? 'º' : posNum === 2 ? 'º' : posNum === 3 ? 'º' : 'º';

  const posGradientClass =
    posNum === 1
      ? 'from-yellow-200 via-amber-400 to-yellow-600 border-amber-200 text-amber-950 shadow-[0_0_24px_rgba(250,204,21,0.75)]'
      : posNum === 2
      ? 'from-white via-slate-200 to-slate-400 border-white text-slate-900 shadow-[0_0_18px_rgba(226,232,240,0.65)]'
      : posNum === 3
      ? 'from-amber-400 via-orange-500 to-amber-800 border-amber-300 text-white shadow-[0_0_18px_rgba(249,115,22,0.65)]'
      : 'from-sky-300 via-blue-500 to-indigo-800 border-sky-200 text-white shadow-[0_0_14px_rgba(56,189,248,0.55)]';

  const progressPct = Math.min(
    100,
    Math.max(0, Math.round((currentDistMeters / Math.max(1, totalDistMeters)) * 100))
  );
  const standings = raceProgress?.standings || [];
  const visibleStandings = standings.filter((s) => s.position <= 4 || s.isPlayer);

  const activeMode = raceProgress?.gameMode || 'grand_prix';
  const isBattle = activeMode === 'balloon_battle';
  const isTimeTrial = activeMode === 'time_trial';
  const balloonsLeft = raceProgress?.balloonsLeft ?? 3;
  const battleScore = raceProgress?.battleScore ?? 0;
  const battleTimeLeft = raceProgress?.timeRemainingSec ?? 75;
  const checkpointsPassed = raceProgress?.checkpointsPassed ?? 0;
  const totalCheckpoints = raceProgress?.totalCheckpoints ?? 3;
  const mushroomsLeft = raceProgress?.mushroomsLeft ?? 0;

  return (
    <div className="fixed inset-0 pointer-events-none z-10 flex flex-col justify-between p-3 sm:p-4 select-none">
      {/* Start-of-Race "¡YA!" / "¡BATALLA!" Arcade Banner */}
      {showGoBanner && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-30">
          <div className="px-8 py-3 rounded-3xl bg-slate-950/65 border-2 border-amber-300/70">
            <span className="text-5xl sm:text-7xl font-black italic tracking-tight bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-600 bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)]">
              {isBattle ? '¡BATALLA!' : '¡YA!'}
            </span>
          </div>
        </div>
      )}

      {/* Lap Transition Arcade Banner (Vuelta 2/3 & Última Vuelta) */}
      {!showGoBanner && lapBanner && (
        <div className="fixed inset-0 flex items-start justify-center pt-24 pointer-events-none z-30">
          <div className="px-7 py-2.5 rounded-3xl bg-slate-950/85 border-2 border-cyan-300 shadow-2xl">
            <span className="text-3xl sm:text-5xl font-black italic tracking-tight bg-gradient-to-b from-cyan-100 via-amber-300 to-orange-500 bg-clip-text text-transparent drop-shadow">
              {lapBanner}
            </span>
          </div>
        </div>
      )}

      {/* Mini-Turbo Charge Spark Notification Banner */}
      {raceProgress?.driftSparks && raceProgress.driftSparks !== 'none' && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 pointer-events-none flex items-center gap-2 px-4 py-1.5 rounded-full border-2 border-cyan-300 bg-cyan-950/95 text-cyan-200 font-black text-xs sm:text-sm tracking-wider uppercase shadow-2xl">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>¡MINI-TURBO {raceProgress.driftSparks === 'orange' ? 'SÚPER' : 'LISTO'}!</span>
        </div>
      )}

      {/* TOP BAR: Crystal Held Item (left, padded past Mute) + Gold Chrome TIME & LAP (right, padded past Claxon) */}
      <div className="flex items-start justify-between w-full gap-2">
        {/* Left Cluster: Held Item Crystal Box + Driver Pill */}
        <div className="pointer-events-auto flex items-center gap-2 pl-13 sm:pl-14">
          <div className="w-13 h-13 sm:w-14 sm:h-14 bg-gradient-to-b from-slate-900/95 to-blue-950/95 border-2 border-cyan-300/90 ring-2 ring-amber-300/50 rounded-2xl flex items-center justify-center text-2xl shadow-[0_0_16px_rgba(34,211,238,0.45)] relative overflow-hidden p-1">
            {raceProgress?.heldItem ? (
              raceProgress.heldItem.imageUrl ? (
                <img
                  src={raceProgress.heldItem.imageUrl}
                  alt={raceProgress.heldItem.name}
                  className="w-full h-full object-contain rounded-lg"
                />
              ) : (
                <span>{raceProgress.heldItem.icon}</span>
              )
            ) : (
              <span className="text-cyan-300/45 font-mono font-black text-2xl">?</span>
            )}
          </div>

          <div className="hidden md:flex items-center gap-2 bg-slate-950/85 border border-slate-700/80 rounded-2xl px-2.5 py-1.5 shadow-xl">
            <TPLPortrait
              characterId={driver.characterId || 'mb_mii_m'}
              size={32}
              alt={driver.name}
              className="w-8 h-8 rounded-lg border border-amber-400/70"
            />
            <div className="flex flex-col min-w-0 leading-tight">
              <span className="text-xs font-black text-white truncate max-w-[120px]">
                {driver.name}
              </span>
              <span className="text-[10px] text-sky-300 truncate max-w-[120px]">
                {truck.name}
              </span>
            </div>
          </div>
        </div>

        {/* Center Progress Strip (Desktop) */}
        <div className="hidden lg:flex flex-col items-center gap-1 bg-slate-950/85 border border-slate-700/80 rounded-2xl px-4 py-1.5 shadow-xl min-w-[210px]">
          <div className="flex items-center justify-between w-full text-[11px] font-bold gap-3">
            <span className="text-slate-300 flex items-center gap-1">
              <Flag className="w-3.5 h-3.5 text-cyan-400" /> {level.name}
            </span>
            <span className="tabular-nums font-mono font-black text-emerald-300">
              CP {checkpointsPassed}/{totalCheckpoints}
            </span>
            <span className="tabular-nums font-mono font-black text-amber-300">{progressPct}%</span>
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
            <div
              className="h-full transition-all duration-200 bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-400"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Right Cluster: Metallic Gold TIME & LAP (or Battle Timer/Score) + Speed + Pause */}
        <div className="pointer-events-auto flex items-center gap-2 pr-0 pt-12 sm:pt-0 sm:pr-36">
          {isBattle ? (
            <div className="bg-slate-950/85 border-2 border-rose-400/80 rounded-2xl px-3 py-1.5 shadow-xl flex flex-col items-end leading-none">
              <div className="flex items-baseline gap-1.5">
                <span className="text-[10px] font-black italic tracking-wider text-rose-300 uppercase">
                  BATALLA
                </span>
                <span className="font-mono italic font-black text-sm sm:text-base tabular-nums text-amber-300">
                  {battleTimeLeft}s
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-[10px] font-black text-emerald-300">
                  💥 {battleScore}
                </span>
                <span className="text-xs tracking-tight">
                  {'🎈'.repeat(Math.max(0, balloonsLeft))}
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-slate-950/85 border-2 border-amber-400/70 rounded-2xl px-3 py-1.5 shadow-xl flex flex-col items-end leading-none">
              <div className="flex items-baseline gap-1.5">
                <span className="text-[10px] font-black italic tracking-wider text-amber-300 uppercase">
                  {isTimeTrial ? 'CRONO' : 'TIEMPO'}
                </span>
                <span className="font-mono italic font-black text-sm sm:text-base tabular-nums bg-gradient-to-b from-yellow-100 via-amber-300 to-amber-500 bg-clip-text text-transparent">
                  {formatRaceTime(elapsedMs)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-[10px] font-black italic tracking-wider text-amber-300 uppercase">
                  VUELTA
                </span>
                <span className="font-mono italic font-black text-xs sm:text-sm tabular-nums text-white">
                  {raceProgress?.lap || 1}/{raceProgress?.totalLaps || 3}
                </span>
                {isTimeTrial ? (
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/25 border border-rose-400/60 text-[9px] font-black text-rose-200">
                    🍄 ×{mushroomsLeft}
                  </span>
                ) : (
                  <span className="px-1.5 py-0.5 rounded bg-sky-500/25 border border-sky-400/50 text-[9px] font-black text-sky-200">
                    {engineCC}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Speedometer + Live FPS */}
          <div className="hidden sm:flex items-center gap-2 bg-slate-950/85 border border-slate-700 rounded-2xl px-2.5 py-1.5 shadow-xl">
            <Gauge className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="flex flex-col items-end leading-none">
              <span className="tabular-nums font-mono font-black text-base text-amber-300">
                {speedKmh}
              </span>
              <span className="text-[8px] font-bold text-slate-400 uppercase">KM/H</span>
            </div>
            <div className="pl-2 border-l border-slate-700 flex flex-col items-end leading-none">
              <span className="tabular-nums font-mono font-black text-xs text-cyan-300">
                {currentFps}
              </span>
              <span className="text-[8px] font-bold text-slate-400 uppercase">FPS</span>
            </div>
          </div>

          <button
            onClick={onPauseToggle}
            className="p-2.5 bg-slate-950/90 border border-slate-700 rounded-2xl text-slate-200 hover:text-white active:scale-95 transition-all shadow-xl"
            title="Pausa"
          >
            ⏸
          </button>
        </div>
      </div>

      {/* MIDDLE ROW: Giant Metallic Rank Badge + TPL Standings (left, clear of wheel) & Weather/Minimap (right) */}
      <div className="flex items-center justify-between w-full my-auto pointer-events-none">
        {/* Left: Metallic Chrome Position Badge + Compact Standings */}
        <div className="flex items-center gap-2.5">
          {/* Giant Chrome Rank / Balloon Emblem */}
          {isBattle ? (
            <div
              className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-b border-2 flex flex-col items-center justify-center leading-none ${
                balloonsLeft <= 1
                  ? 'from-rose-500 via-red-600 to-rose-900 border-rose-200 text-white shadow-[0_0_24px_rgba(244,63,94,0.8)]'
                  : 'from-pink-400 via-rose-500 to-indigo-800 border-white text-white shadow-[0_0_20px_rgba(244,114,182,0.65)]'
              }`}
            >
              <span className="text-2xl sm:text-3xl leading-none">🎈</span>
              <span className="text-sm sm:text-base font-black tabular-nums mt-0.5">× {balloonsLeft}</span>
            </div>
          ) : (
            <div
              className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-b border-2 flex flex-col items-center justify-center leading-none ${posGradientClass}`}
            >
              <div className="flex items-baseline italic font-black">
                <span className="text-3xl sm:text-4xl drop-shadow">{isTimeTrial ? 1 : posNum}</span>
                <span className="text-sm sm:text-base">{posOrdinal}</span>
              </div>
              <span className="text-[9px] font-mono font-black opacity-80">
                {isTimeTrial ? 'SOLO' : '/ 13'}
              </span>
            </div>
          )}

          {/* Vertical Track Progress & Live 32x32 TPL Standings (Desktop/Tablet) */}
          {visibleStandings.length > 0 && (
            <div className="hidden md:flex items-center gap-2">
              <div className="relative w-2.5 h-36 bg-slate-950/85 border border-slate-700 rounded-full py-2 shadow-xl">
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 text-[10px]">🏁</div>
                {standings.map((racer) => (
                  <div
                    key={racer.id}
                    style={{ bottom: `${Math.min(95, Math.max(4, racer.progressPct))}%` }}
                    className={`absolute left-1/2 -translate-x-1/2 translate-y-1/2 transition-all duration-150 ${
                      racer.isPlayer ? 'z-20 scale-110' : 'z-10 opacity-80'
                    }`}
                  >
                    <TPLPortrait
                      characterId={racer.characterId}
                      size={32}
                      alt={racer.name}
                      className={`w-5 h-5 rounded border ${
                        racer.isPlayer ? 'border-amber-300 ring-2 ring-amber-400/70' : 'border-white/70'
                      }`}
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-1 bg-slate-950/80 border border-slate-700/80 rounded-2xl p-1.5 shadow-xl w-40">
                {visibleStandings.map((racer) => (
                  <div
                    key={racer.id}
                    className={`flex items-center gap-1.5 px-1.5 py-0.5 rounded-lg text-[11px] ${
                      racer.isPlayer
                        ? 'bg-amber-400/25 border border-amber-300/70 text-white font-bold'
                        : 'text-slate-300'
                    }`}
                  >
                    <span className="w-5 font-mono font-black tabular-nums text-amber-300">
                      {racer.position}º
                    </span>
                    <TPLPortrait
                      characterId={racer.characterId}
                      size={32}
                      alt={racer.name}
                      className="w-6 h-6 rounded border border-white/40"
                    />
                    <span className="truncate flex-1">{racer.name.split(' ')[0]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Weather Badge & Live Track Minimap (All 5 Circuits) */}
        <div className="flex flex-col items-end gap-2">
          <div className="hidden sm:flex items-center gap-2 bg-slate-950/80 border border-slate-700/80 rounded-2xl px-2.5 py-1.5 shadow-xl">
            <span className="text-lg">{weather.icon}</span>
            <div className="flex flex-col text-right leading-tight">
              <span className="text-[10px] font-bold text-slate-200">{weather.name}</span>
              <span className="text-[9px] font-mono text-cyan-300 tabular-nums">
                <Thermometer className="w-2.5 h-2.5 inline mr-0.5 text-amber-400" />
                {weather.temperatureC}°C · <Wind className="w-2.5 h-2.5 inline text-cyan-400" />{' '}
                {Math.round(weather.gripMultiplier * 100)}%
              </span>
            </div>
          </div>

          <div className="bg-slate-950/85 border-2 border-slate-600/80 rounded-2xl p-1.5 shadow-xl flex flex-col items-center gap-1">
            <span className="text-[8px] font-black uppercase tracking-wider text-sky-300">
              Mapa {engineCC === 'Mirror' ? '⇄' : ''}
            </span>
            <TrackMinimap
              level={level}
              engineCC={engineCC}
              standings={standings}
              playerCharacterId={driver.characterId || 'mb_mii_m'}
              playerProgressPct={progressPct}
              size="md"
              className="bg-slate-900/90 border border-slate-700"
            />
          </div>
        </div>
      </div>

      {/* BOTTOM DOCK: Collapsible Circuit & Live Weather Switcher */}
      <div className="pointer-events-auto mx-auto mb-1 flex flex-col items-center">
        <button
          onClick={() => setIsDockCollapsed(!isDockCollapsed)}
          className="px-3 py-1 bg-slate-950/90 border border-slate-700 border-b-0 rounded-t-xl text-[11px] font-bold text-slate-300 hover:text-white flex items-center gap-1 shadow-lg whitespace-nowrap"
        >
          {isDockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{isDockCollapsed ? 'Pista & Clima' : 'Ocultar'}</span>
        </button>

        {!isDockCollapsed && (
          <div className="bg-slate-950/90 border border-slate-700 rounded-2xl p-2 px-4 shadow-2xl max-w-2xl w-full flex flex-wrap items-center justify-between gap-2.5 text-xs text-slate-300">
            <div className="flex items-center gap-2 min-w-0">
              <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-bold text-amber-300 truncate">{level.name}</span>
              <span className="text-[11px] font-mono text-slate-400 shrink-0">
                {currentDistMeters}m/{totalDistMeters}m
              </span>
            </div>

            {onChangeTargetFps && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-slate-900 border border-slate-800 shrink-0">
                <span className="text-[10px] font-mono font-black text-cyan-300 tabular-nums">
                  {targetFps} FPS
                </span>
                <input
                  type="range"
                  min={1}
                  max={120}
                  value={targetFps}
                  onChange={(e) => onChangeTargetFps(Number(e.target.value))}
                  className="w-16 accent-cyan-400 cursor-pointer"
                  title="Límite de FPS (1 a 120 FPS)"
                />
                {[120, 60, 30, 1].map((fpsVal) => (
                  <button
                    key={fpsVal}
                    onClick={() => onChangeTargetFps(fpsVal)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                      targetFps === fpsVal
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {fpsVal}
                  </button>
                ))}
              </div>
            )}

            {onToggleRTX && (
              <button
                onClick={onToggleRTX}
                className={`px-2.5 py-1 rounded-xl border text-[11px] font-black transition-all shrink-0 ${
                  rtxEnabled
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300 shadow'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                }`}
                title="Alternar RTX (Reflejos, Clearcoat y Bloom)"
              >
                RTX {rtxEnabled ? 'ON' : 'OFF'}
              </button>
            )}

            {onWeatherChange && (
              <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800 shrink-0">
                {(['sunny', 'rain', 'sandstorm', 'snow'] as WeatherType[]).map((wKey) => {
                  const preset = WEATHER_PRESETS[wKey];
                  const isActive = weather.type === wKey;
                  return (
                    <button
                      key={wKey}
                      onClick={() => onWeatherChange(preset)}
                      className={`px-2 py-1 rounded-lg text-xs transition-all ${
                        isActive
                          ? 'bg-amber-500/25 border border-amber-400/60 text-amber-300 font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title={preset.name}
                    >
                      {preset.icon}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
