/**
 * Mario Kart Wii 3D GP - Pause, Victory (Award.szs 32x32 TPL Results), and Game Over Modals
 */

import React from 'react';
import { Trophy, RefreshCw, Play, ShieldAlert, Award, Clock, Flag } from 'lucide-react';
import { sound } from '../game/audio';
import { EngineCC, GameMode, RaceStandingEntry, TrophyRank } from '../game/types';
import { TPLPortrait } from './TPLPortrait';

interface VictoryModalProps {
  stats: {
    timeSec: number;
    position: number;
    score: number;
    standings?: RaceStandingEntry[];
  };
  gameMode?: GameMode;
  timeTrialResult?: {
    bestTimeSec: number;
    isNewRecord: boolean;
  } | null;
  licenseReward?: {
    licenseName: string;
    vrPoints: number;
    vrDelta: number;
    earnedTrophy: TrophyRank;
    engineCC: EngineCC;
  } | null;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  stats,
  gameMode = 'grand_prix',
  timeTrialResult,
  licenseReward,
  onRestart,
  onMainMenu,
}) => {
  const standings = stats.standings || [];

  const titleText =
    gameMode === 'balloon_battle'
      ? '¡Victoria en Batalla de Globos!'
      : gameMode === 'time_trial'
      ? '¡Contrarreloj Completado!'
      : gameMode === 'vs_race'
      ? '¡Carrera VS Completada!'
      : '¡Carrera Completada!';

  const subtitleText =
    gameMode === 'balloon_battle'
      ? 'Sobreviviste con tus globos y venciste a los rivales'
      : gameMode === 'time_trial'
      ? 'Registro oficial en circuito contra el crono'
      : 'Resultados finales contra los 12 bots';

  const trophyLabel =
    licenseReward?.earnedTrophy === 'gold'
      ? '🏆 Trofeo de Oro'
      : licenseReward?.earnedTrophy === 'silver'
      ? '🥈 Trofeo de Plata'
      : licenseReward?.earnedTrophy === 'bronze'
      ? '🥉 Trofeo de Bronce'
      : 'Sin trofeo (Top 3 requerido)';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 select-none overflow-y-auto">
      <div className="bg-slate-900 border border-emerald-500/40 rounded-3xl max-w-lg w-full p-6 shadow-2xl flex flex-col items-center gap-4 text-center text-slate-100 my-auto">
        <div className="p-3.5 bg-emerald-500/20 border border-emerald-500/40 rounded-2xl text-emerald-400 shadow-lg">
          <Trophy className="w-10 h-10" />
        </div>

        <div>
          <h2 className="text-2xl font-black text-white tracking-tight">{titleText}</h2>
          <p className="text-xs text-slate-400 mt-1">{subtitleText}</p>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-3 w-full bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
          <div className="flex flex-col items-center">
            <span className="text-slate-400 text-[11px] font-semibold flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-cyan-400" /> Tiempo
            </span>
            <span className="font-mono tabular-nums font-black text-base text-cyan-300">{stats.timeSec}s</span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-slate-400 text-[11px] font-semibold flex items-center gap-1">
              <Flag className="w-3.5 h-3.5 text-emerald-400" /> Posición
            </span>
            <span className="font-mono tabular-nums font-black text-base text-emerald-400">
              {gameMode === 'time_trial' ? 'SOLO' : `${stats.position}º / 13`}
            </span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-slate-400 text-[11px] font-semibold flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-amber-400" /> Puntos
            </span>
            <span className="font-mono tabular-nums font-black text-base text-amber-400">{stats.score}</span>
          </div>
        </div>

        {/* Time Trial Best Record Card */}
        {gameMode === 'time_trial' && timeTrialResult && (
          <div className="w-full bg-emerald-950/60 border border-emerald-400/50 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <div className="text-left">
              <span className="block font-bold text-white">
                {timeTrialResult.isNewRecord ? '🔥 ¡Nuevo Récord de Circuito!' : '⏱ Mejor Tiempo Registrado'}
              </span>
              <span className="block text-[11px] text-emerald-300 font-semibold">
                Contrarreloj con 3 Champiñones Turbo
              </span>
            </div>
            <span className="font-mono tabular-nums font-black text-lg text-amber-300">
              {timeTrialResult.bestTimeSec}s
            </span>
          </div>
        )}

        {/* Driver License Trophy & VR Update */}
        {licenseReward && (
          <div className="w-full bg-blue-950/60 border border-sky-400/40 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <div className="text-left">
              <span className="block font-bold text-white">
                Licencia: {licenseReward.licenseName} ({licenseReward.engineCC})
              </span>
              <span className="block text-[11px] text-amber-300 font-semibold">{trophyLabel}</span>
            </div>
            <div className="text-right font-mono tabular-nums">
              <span className="block font-black text-sky-300">{licenseReward.vrPoints} VR</span>
              <span
                className={`block text-[11px] font-bold ${
                  licenseReward.vrDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {licenseReward.vrDelta >= 0 ? `+${licenseReward.vrDelta}` : licenseReward.vrDelta} VR
              </span>
            </div>
          </div>
        )}

        {/* Award.szs Final Classification with 32x32 TPL Icons */}
        {standings.length > 0 && (
          <div className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-3 text-left">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold pb-2 mb-2 border-b border-slate-800">
              <span>Clasificación Final</span>
              <span>Íconos TPL 32×32</span>
            </div>
            <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
              {standings.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs ${
                    entry.isPlayer
                      ? 'bg-sky-500/20 border border-sky-400/60 text-white font-bold'
                      : 'bg-slate-900/80 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 font-mono tabular-nums font-black text-amber-300">
                      {entry.position}º
                    </span>
                    <TPLPortrait
                      characterId={entry.characterId}
                      size={32}
                      alt={entry.name}
                      className="w-8 h-8 rounded-lg border border-white/40"
                    />
                    <span className="truncate">{entry.name}</span>
                  </div>
                  <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
                    {entry.isPlayer ? 'Tú' : `${Math.round(entry.progressPct)}%`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 w-full pt-1">
          <button
            onClick={() => {
              sound.playClick();
              onMainMenu();
            }}
            className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-colors whitespace-nowrap"
          >
            Menú Principal
          </button>
          <button
            onClick={() => {
              sound.playClick();
              onRestart();
            }}
            className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" /> Repetir Carrera
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  reason: string;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({ reason, onRestart, onMainMenu }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 select-none">
      <div className="bg-slate-900 border border-rose-500/40 rounded-3xl max-w-md w-full p-6 shadow-2xl flex flex-col items-center gap-5 text-center text-slate-100">
        <div className="p-4 bg-rose-500/20 border border-rose-500/40 rounded-3xl text-rose-400 shadow-xl">
          <ShieldAlert className="w-12 h-12" />
        </div>

        <div>
          <h2 className="text-2xl font-black text-white tracking-tight">¡Carrera Terminada!</h2>
          <p className="text-xs text-rose-400 font-medium mt-1">{reason}</p>
        </div>

        <div className="flex items-center gap-3 w-full pt-2">
          <button
            onClick={onMainMenu}
            className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-colors whitespace-nowrap"
          >
            Menú Principal
          </button>
          <button
            onClick={onRestart}
            className="flex-1 py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" /> Reintentar
          </button>
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({ onResume, onRestart, onMainMenu }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 select-none">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl flex flex-col items-center gap-5 text-center text-slate-100">
        <h2 className="text-xl font-black text-white tracking-tight">Carrera en Pausa</h2>

        <div className="flex flex-col gap-3 w-full">
          <button
            onClick={onResume}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" /> Reanudar Carrera
          </button>

          <button
            onClick={onRestart}
            className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" /> Reiniciar Carrera
          </button>

          <button
            onClick={onMainMenu}
            className="w-full py-3 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-white font-bold text-xs rounded-xl whitespace-nowrap"
          >
            Volver al Menú
          </button>
        </div>
      </div>
    </div>
  );
};
