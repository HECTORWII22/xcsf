/**
 * Kart 3D GP - Driver License Card Modal
 * Recreates the classic Mario Kart Wii metallic checkerboard Driver License Card
 * with 4 persistent slots, editable pilot names, 50cc/100cc/150cc/Mirror trophy matrix,
 * and side-by-side reference preview.
 */

import React, { useState } from 'react';
import {
  DriverLicense,
  DriverPlugin,
  EngineCC,
  LevelConfig,
  TrophyRank,
} from '../game/types';
import {
  CUP_EMBLEMS,
  ENGINE_CLASSES,
  ENGINE_CLASS_ORDER,
  getLicenseStarRank,
} from '../game/licenses';
import { TPLPortrait } from './TPLPortrait';
import { sound } from '../game/audio';
import {
  Check,
  Edit3,
  Eye,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';

interface LicenseModalProps {
  licenses: DriverLicense[];
  activeLicenseId: string;
  selectedCC: EngineCC;
  selectedDriver: DriverPlugin;
  levels: LevelConfig[];
  onSelectLicense: (licenseId: string) => void;
  onUpdateLicense: (license: DriverLicense) => void;
  onResetLicense: (licenseId: string) => void;
  onSelectCC: (cc: EngineCC) => void;
  onSelectLevel: (level: LevelConfig) => void;
  onClose: () => void;
}

const TROPHY_STYLE: Record<
  TrophyRank,
  {
    bgClass: string;
    label: string;
    medalEmoji: string;
  }
> = {
  gold: {
    bgClass:
      'bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-600 border-yellow-200 shadow-[inset_0_1px_4px_rgba(255,255,255,0.85),0_0_8px_rgba(250,204,21,0.55)] text-amber-950',
    label: 'Oro (1º)',
    medalEmoji: '🏆',
  },
  silver: {
    bgClass:
      'bg-gradient-to-br from-slate-100 via-slate-300 to-slate-500 border-white shadow-[inset_0_1px_4px_rgba(255,255,255,0.85)] text-slate-900',
    label: 'Plata (2º)',
    medalEmoji: '🥈',
  },
  bronze: {
    bgClass:
      'bg-gradient-to-br from-amber-500 via-orange-600 to-amber-800 border-amber-300 shadow-[inset_0_1px_3px_rgba(255,255,255,0.55)] text-amber-50',
    label: 'Bronce (3º)',
    medalEmoji: '🥉',
  },
  none: {
    bgClass:
      'bg-slate-900/90 border-slate-700/90 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] text-slate-700',
    label: 'Sin trofeo',
    medalEmoji: '',
  },
};

export const LicenseModal: React.FC<LicenseModalProps> = ({
  licenses,
  activeLicenseId,
  selectedCC,
  selectedDriver,
  levels,
  onSelectLicense,
  onUpdateLicense,
  onResetLicense,
  onSelectCC,
  onSelectLevel,
  onClose,
}) => {
  const activeLicense =
    licenses.find((l) => l.id === activeLicenseId) || licenses[0];

  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(activeLicense?.playerName || 'Piloto GP');
  const [showReferenceImg, setShowReferenceImg] = useState(false);
  const [inspectedCell, setInspectedCell] = useState<{
    cc: EngineCC;
    level: LevelConfig;
    rank: TrophyRank;
  } | null>(null);

  if (!activeLicense) return null;

  const starRank = getLicenseStarRank(activeLicense);

  const handleSlotChange = (lic: DriverLicense) => {
    sound.playClick();
    setIsEditingName(false);
    setNameDraft(lic.playerName);
    setInspectedCell(null);
    onSelectLicense(lic.id);
  };

  const handleSaveName = () => {
    const trimmed = nameDraft.trim().slice(0, 14) || 'Piloto GP';
    sound.playClick();
    onUpdateLicense({
      ...activeLicense,
      playerName: trimmed,
    });
    setNameDraft(trimmed);
    setIsEditingName(false);
  };

  const handleSyncActiveDriver = () => {
    sound.playVictory();
    onUpdateLicense({
      ...activeLicense,
      characterId: selectedDriver.characterId || 'mb_mii_m',
    });
  };

  // Count earned medals for summary
  let goldCount = 0;
  let totalMedals = 0;
  ENGINE_CLASS_ORDER.forEach((cc) => {
    levels.forEach((lvl) => {
      const r = activeLicense.trophies?.[cc]?.[lvl.id] || 'none';
      if (r !== 'none') totalMedals += 1;
      if (r === 'gold') goldCount += 1;
    });
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-sm overflow-y-auto select-none">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl flex flex-col gap-4 my-auto text-slate-100">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                Licencias de Piloto GP
              </h2>
              <p className="text-xs text-slate-400">
                4 ranuras guardadas · Trofeos por cilindrada (50cc, 100cc, 150cc, Mirror)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                sound.playClick();
                setShowReferenceImg((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                showReferenceImg
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showReferenceImg ? 'Ocultar Ejemplo' : 'Ver Ejemplo Original'}</span>
            </button>

            <button
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4 License Slot Switcher */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {licenses.map((lic) => {
            const isActive = lic.id === activeLicense.id;
            const slotStars = getLicenseStarRank(lic);
            return (
              <button
                key={lic.id}
                onClick={() => handleSlotChange(lic)}
                className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-all ${
                  isActive
                    ? 'bg-sky-500/20 border-sky-400 ring-1 ring-sky-400 shadow-md'
                    : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                }`}
              >
                <TPLPortrait
                  characterId={lic.characterId}
                  size={32}
                  alt={lic.playerName}
                  className="w-9 h-9 rounded-lg border border-slate-600 shrink-0 bg-slate-900"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-mono text-sky-400 font-bold">
                      #{lic.slotNumber}
                    </span>
                    {slotStars && (
                      <span className="text-[10px] text-amber-300 font-bold">{slotStars}</span>
                    )}
                  </div>
                  <span className="block text-xs font-bold text-white truncate">
                    {lic.playerName}
                  </span>
                  <span className="block text-[10px] font-mono text-slate-400 tabular-nums">
                    {lic.vrPoints} VR
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Authentic Metallic Double-Bevel License Card */}
        <div className="p-1.5 rounded-2xl bg-gradient-to-b from-slate-200 via-slate-400 to-slate-300 shadow-2xl border border-white/80">
          <div className="p-2 rounded-xl bg-gradient-to-b from-slate-600 via-slate-700 to-slate-500 border-2 border-slate-300/80 flex flex-col gap-2">
            {/* Top Row: Portrait (left) + Name & VR/Stars Bar (right) */}
            <div className="grid grid-cols-12 gap-2 items-stretch">
              {/* Driver 3D Portrait Checkerboard Box */}
              <div className="col-span-4 sm:col-span-3 p-1 rounded-lg bg-gradient-to-b from-slate-200 to-slate-400 border border-slate-800 flex flex-col items-center justify-center relative">
                <div className="w-full h-24 sm:h-28 rounded bg-[repeating-conic-gradient(#0b278d_0_90deg,#020933_90deg_180deg)] [background-size:14px_14px] border-2 border-slate-800 flex items-center justify-center overflow-hidden relative">
                  <TPLPortrait
                    characterId={activeLicense.characterId}
                    size={64}
                    alt={activeLicense.playerName}
                    className="w-20 h-20 sm:w-24 sm:h-24 object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.85)]"
                  />
                  <button
                    onClick={handleSyncActiveDriver}
                    title={`Asignar piloto actual (${selectedDriver.name})`}
                    className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-slate-950/85 hover:bg-sky-600 border border-sky-400/60 text-[9px] font-bold text-sky-200 flex items-center gap-1 transition-colors"
                  >
                    <UserCheck className="w-3 h-3" />
                    <span className="hidden sm:inline">Usar actual</span>
                  </button>
                </div>
              </div>

              {/* Name Plate + VR / Stars Status Bar */}
              <div className="col-span-8 sm:col-span-9 flex flex-col gap-1.5 justify-between">
                {/* Name Bar */}
                <div className="p-1 rounded-lg bg-gradient-to-b from-slate-200 to-slate-400 border border-slate-800">
                  <div className="px-3 py-2 rounded bg-[repeating-conic-gradient(#0f38b8_0_90deg,#031048_90deg_180deg)] [background-size:14px_14px] border border-slate-900 flex items-center justify-between gap-2 min-h-[54px]">
                    {isEditingName ? (
                      <div className="flex items-center gap-2 w-full">
                        <input
                          type="text"
                          value={nameDraft}
                          maxLength={14}
                          autoFocus
                          onChange={(e) => setNameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveName();
                            if (e.key === 'Escape') setIsEditingName(false);
                          }}
                          className="flex-1 bg-slate-950/90 border border-sky-400 rounded-lg px-2.5 py-1 text-base sm:text-xl font-black text-white outline-none"
                        />
                        <button
                          onClick={handleSaveName}
                          className="p-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                          title="Guardar nombre"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="text-xl sm:text-3xl font-black tracking-tight text-white drop-shadow-[0_2px_6px_rgba(96,165,250,0.95)] truncate">
                          {activeLicense.playerName}
                        </span>
                        <button
                          onClick={() => {
                            sound.playClick();
                            setNameDraft(activeLicense.playerName);
                            setIsEditingName(true);
                          }}
                          className="px-2 py-1 rounded-lg bg-slate-950/75 hover:bg-slate-900 border border-sky-300/40 text-sky-200 text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Editar</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Star Rank + VR + Wins Bar */}
                <div className="p-1 rounded-lg bg-gradient-to-b from-slate-200 to-slate-400 border border-slate-800">
                  <div className="px-3 py-1.5 rounded bg-[repeating-conic-gradient(#0b278d_0_90deg,#020933_90deg_180deg)] [background-size:14px_14px] border border-slate-900 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-amber-300 text-sm sm:text-base drop-shadow">
                        {starRank || 'RANGO GP'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-sky-500/25 border border-sky-400/50 font-mono font-black text-sky-200 tabular-nums">
                        {activeLicense.vrPoints} VR
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-bold text-slate-200 tabular-nums">
                      <span>🏁 {activeLicense.racesCompleted} carreras</span>
                      <span className="text-amber-300">🏆 {goldCount}/{levels.length * 4} oros</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Section: CC Classes x Circuits Trophy Grid */}
            <div className="p-1.5 rounded-xl bg-gradient-to-b from-slate-300 to-slate-500 border border-slate-900">
              <div className="grid grid-cols-12 gap-1.5 items-center">
                {/* Top-left corner badge */}
                <div className="col-span-4 sm:col-span-4 px-2 py-1.5 rounded bg-slate-950/90 border border-slate-700 text-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300 block">
                    Cilindrada Activa
                  </span>
                  <span className="text-xs font-black text-white">{selectedCC}</span>
                </div>

                {/* Circuit / Cup Header Icons */}
                <div className="col-span-8 sm:col-span-8 grid grid-cols-5 gap-1">
                  {levels.map((lvl) => {
                    const emblem = CUP_EMBLEMS[lvl.id] || {
                      levelId: lvl.id,
                      shortName: lvl.name.slice(0, 8),
                      emoji: '🏁',
                      accent: '#38bdf8',
                    };
                    return (
                      <button
                        key={lvl.id}
                        onClick={() => {
                          sound.playClick();
                          onSelectLevel(lvl);
                        }}
                        title={`${lvl.name} (${lvl.distanceMeters}m)`}
                        className="h-10 sm:h-11 rounded bg-[repeating-conic-gradient(#0b278d_0_90deg,#031048_90deg_180deg)] [background-size:10px_10px] border border-slate-200/80 hover:border-amber-300 flex flex-col items-center justify-center p-0.5 shadow-inner transition-colors"
                      >
                        {lvl.minimapUrl ? (
                          <img
                            src={lvl.minimapUrl}
                            alt={lvl.name}
                            className="w-5 h-5 object-contain bg-white/95 rounded p-0.5"
                          />
                        ) : (
                          <span className="text-base sm:text-lg leading-none">{emblem.emoji}</span>
                        )}
                        <span className="text-[8px] font-bold text-slate-200 truncate max-w-full leading-none mt-0.5">
                          {emblem.shortName}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* 4 Rows: 50cc, 100cc, 150cc, Mirror */}
                {ENGINE_CLASS_ORDER.map((cc) => {
                  const spec = ENGINE_CLASSES[cc];
                  const isCCSelected = selectedCC === cc;
                  return (
                    <React.Fragment key={cc}>
                      {/* CC Row Selector Pill */}
                      <button
                        onClick={() => {
                          sound.playClick();
                          onSelectCC(cc);
                        }}
                        className={`col-span-4 sm:col-span-4 h-10 sm:h-11 px-2 rounded border-2 flex items-center justify-center gap-1.5 font-black text-sm sm:text-base tracking-wide transition-all ${
                          isCCSelected
                            ? 'bg-gradient-to-b from-sky-500 to-blue-800 border-amber-300 text-white shadow-[0_0_10px_rgba(56,189,248,0.65)] scale-[1.01]'
                            : 'bg-gradient-to-b from-blue-700 to-blue-950 border-slate-300/80 text-sky-200 hover:border-sky-300'
                        }`}
                      >
                        <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                          {spec.label}
                        </span>
                        {isCCSelected && (
                          <span className="text-[9px] px-1 py-0.5 rounded bg-amber-400 text-slate-950 font-black uppercase">
                            ON
                          </span>
                        )}
                      </button>

                      {/* 5 Trophy Squares */}
                      <div className="col-span-8 sm:col-span-8 grid grid-cols-5 gap-1">
                        {levels.map((lvl) => {
                          const rank: TrophyRank =
                            activeLicense.trophies?.[cc]?.[lvl.id] || 'none';
                          const style = TROPHY_STYLE[rank];
                          return (
                            <button
                              key={`${cc}_${lvl.id}`}
                              onClick={() => {
                                sound.playClick();
                                onSelectCC(cc);
                                onSelectLevel(lvl);
                                setInspectedCell({ cc, level: lvl, rank });
                              }}
                              title={`${spec.label} · ${lvl.name}: ${style.label}`}
                              className="h-10 sm:h-11 rounded bg-gradient-to-b from-blue-900 to-slate-950 border border-slate-300/70 p-1 flex items-center justify-center hover:border-amber-300 transition-colors"
                            >
                              <div
                                className={`w-full h-full rounded-sm border flex items-center justify-center text-xs sm:text-sm font-black ${style.bgClass}`}
                              >
                                {style.medalEmoji}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Optional Reference Example Drawer */}
        {showReferenceImg && (
          <div className="bg-slate-950 border border-amber-500/40 rounded-2xl p-3 flex flex-col sm:flex-row items-center gap-4">
            <img
              src="./assets/aistudio/image_cd792839.png"
              alt="Ejemplo original de licencia"
              className="w-60 sm:w-64 rounded-xl border border-slate-700 shadow-lg shrink-0"
            />
            <div className="text-xs text-slate-300 space-y-1.5">
              <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                <Sparkles className="w-4 h-4" />
                <span>Ejemplo clásico de Licencia GP (Slot #2 &quot;Dardery&quot;)</span>
              </div>
              <p className="text-slate-400">
                La ranura <strong className="text-white">#2 (Dardery)</strong> muestra una licencia completa con todos los cuadros en oro en 50cc, 100cc, 150cc y Mirror. Selecciona cualquier ranura para correr y desbloquear tus propios trofeos.
              </p>
            </div>
          </div>
        )}

        {/* Footer Info & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
            {inspectedCell ? (
              <span>
                <strong className="text-white">{inspectedCell.cc}</strong> ·{' '}
                {inspectedCell.level.name}:{' '}
                <strong className="text-amber-300">
                  {TROPHY_STYLE[inspectedCell.rank].label}
                </strong>
              </span>
            ) : (
              <span>
                Haz clic en cualquier fila (<strong className="text-sky-300">50cc / 100cc / 150cc / Mirror</strong>) o trofeo para seleccionar pista y cilindrada. ({totalMedals}/{levels.length * 4} medallas)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={() => {
                sound.playClick();
                onResetLicense(activeLicense.id);
              }}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/50 text-slate-300 hover:text-rose-300 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar Ranura</span>
            </button>
            <button
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition-colors whitespace-nowrap"
            >
              Confirmar Licencia
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
