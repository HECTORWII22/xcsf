/**
 * Cargo Master 3D - .actualizm.png Version Update Console
 */

import React, { useState } from 'react';
import {
  createActualizmPatchObject,
  downloadActualizmPNG,
  generateActualizmPatchImage,
  installActualizmPatch,
  isActualizmPatchInstalled,
  removeActualizmPatch,
} from '../game/actualizmPatch';
import { sound } from '../game/audio';
import { ShieldCheck, Download, Trash2, X, FileImage, Sparkles, CheckCircle2 } from 'lucide-react';

interface ActualizmModalProps {
  onClose: () => void;
  onPatchStateChange: (installed: boolean) => void;
}

export const ActualizmModal: React.FC<ActualizmModalProps> = ({ onClose, onPatchStateChange }) => {
  const [isInstalled, setIsInstalled] = useState<boolean>(isActualizmPatchInstalled());
  const patchImgUrl = generateActualizmPatchImage('1.0.0', '5.0.0');

  const handleInstallPatch = () => {
    installActualizmPatch();
    setIsInstalled(true);
    onPatchStateChange(true);
    sound.playVictory();
  };

  const handleUninstallPatch = () => {
    removeActualizmPatch();
    setIsInstalled(false);
    onPatchStateChange(false);
    sound.playClick();
  };

  const handleDownloadPNG = () => {
    const patchObj = createActualizmPatchObject('1.0.0', '5.0.0');
    downloadActualizmPNG(patchObj);
    sound.playClick();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md select-none">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl flex flex-col gap-6 text-slate-100 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-500/40 rounded-2xl text-amber-400">
              <FileImage className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Gestor de Parches <code className="text-amber-400 font-mono">.actualizm.png</code>
              </h2>
              <p className="text-xs text-slate-400">Actualización temporal de versión v1.0.0 a v5.0.0</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Patch Card Image Container */}
        <div className="flex flex-col items-center gap-3 bg-slate-950/80 p-4 rounded-2xl border border-slate-800">
          <img
            src={patchImgUrl}
            alt=".actualizm.png card"
            className="w-full rounded-xl border border-amber-500/40 shadow-xl object-contain"
          />
          <div className="flex items-center justify-between w-full text-xs text-slate-400 px-1">
            <span>Nombre del archivo: <code className="text-amber-300 font-mono">.actualizm.png</code></span>
            <span>Tamaño: <code className="text-cyan-300 font-mono">248.5 KB</code></span>
          </div>
        </div>

        {/* Status Badge */}
        <div className="flex items-center justify-between bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center gap-3">
            {isInstalled ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
            ) : (
              <ShieldCheck className="w-6 h-6 text-slate-500 shrink-0" />
            )}
            <div>
              <div className="text-sm font-bold text-white">
                {isInstalled ? 'Parche Temporal Activo (v5.0.0)' : 'Modo Estándar (v1.0.0)'}
              </div>
              <div className="text-xs text-slate-400">
                {isInstalled
                  ? 'Cyber Hauler y Cyber Driver v5.0 desbloqueados para multijugador.'
                  : 'Versión base v1.0.0 activa.'}
              </div>
            </div>
          </div>

          {isInstalled ? (
            <button
              onClick={handleUninstallPatch}
              className="px-3 py-1.5 bg-rose-600/20 text-rose-300 border border-rose-500/40 rounded-xl text-xs font-bold hover:bg-rose-600/30 flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remover
            </button>
          ) : (
            <button
              onClick={handleInstallPatch}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" /> Aplicar Parche v5.0
            </button>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-between items-center pt-2">
          <button
            onClick={handleDownloadPNG}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Descargar Tarjeta .actualizm.png
          </button>

          <button
            onClick={onClose}
            className="px-6 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs rounded-xl shadow-lg"
          >
            Aceptar
          </button>
        </div>
      </div>
    </div>
  );
};
