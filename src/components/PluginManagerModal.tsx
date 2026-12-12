import React, { useState } from 'react';
import { DriverPlugin, VersionNumber } from '../game/types';
import { MKWII_ROSTER, getRiiModelById } from '../game/RiiStudioLoader';
import { encodeImageToTPLDataUrl, saveDirectTPLDataUrls, TPLColorFormat } from '../game/tplSystem';
import { exportPluginAsJSON, parseMKWiiWBFSFile, saveDriverPlugin, createRandomDriverPlugin, generateRandomDriverDraft } from '../game/plugins';
import { TPLPortrait } from './TPLPortrait';
import { sound } from '../game/audio';
import { UserPlus, Download, Upload, Check, X, Code, Sparkles, Disc, Image as ImageIcon, Shuffle } from 'lucide-react';

interface PluginManagerModalProps {
  plugins: DriverPlugin[];
  selectedPluginId: string;
  onSelectPlugin: (plugin: DriverPlugin) => void;
  onUpdatePlugins: (updated: DriverPlugin[]) => void;
  onClose: () => void;
}

export const PluginManagerModal: React.FC<PluginManagerModalProps> = ({
  plugins,
  selectedPluginId,
  onSelectPlugin,
  onUpdatePlugins,
  onClose,
}) => {
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [isParsingWBFS, setIsParsingWBFS] = useState<boolean>(false);
  const [wbfsStatusMsg, setWbfsStatusMsg] = useState<string>('');
  const [baseModelId, setBaseModelId] = useState<string>('ma_mii_m');
  const [newPluginName, setNewPluginName] = useState<string>('');
  const [newPluginTitle, setNewPluginTitle] = useState<string>('');
  const [newPluginBio, setNewPluginBio] = useState<string>('');
  const [primaryColor, setPrimaryColor] = useState<string>('#0284c7');
  const [tpl64Preview, setTpl64Preview] = useState<string>('');
  const [tpl32Preview, setTpl32Preview] = useState<string>('');
  const [tplFormat, setTplFormat] = useState<TPLColorFormat>('RGB5A3');
  const [minVersion] = useState<VersionNumber>('1.0.0');
  const [speedStat, setSpeedStat] = useState<number>(92);
  const [gripStat, setGripStat] = useState<number>(90);
  const [retentionStat, setRetentionStat] = useState<number>(92);
  const [customScript, setCustomScript] = useState<string>(
    '// Script de Personaje Kart 3D\nfunction onCustomInit(vehicle) {\n  vehicle.customGrip = true;\n}'
  );

  const handleRandomizeForm = () => {
    const draft = generateRandomDriverDraft();
    setBaseModelId(draft.baseModel.id);
    setNewPluginName(draft.name);
    setNewPluginTitle(draft.title);
    setNewPluginBio(draft.bio);
    setPrimaryColor(draft.primaryColor);
    setSpeedStat(draft.speed);
    setGripStat(draft.grip);
    setRetentionStat(draft.retention);
    sound.playClick();
  };

  const handleInstantRandomCharacter = () => {
    const { driver, updatedList } = createRandomDriverPlugin();
    onUpdatePlugins(updatedList);
    onSelectPlugin(driver);
    sound.playVictory();
  };

  const handleImportWBFS = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsingWBFS(true);
    setWbfsStatusMsg(`Analizando cabecera WBFS/ISO ${file.name}...`);
    sound.playDataBeep();

    setTimeout(async () => {
      try {
        setWbfsStatusMsg('Extrayendo modelos .szs y físicas de kart...');
        sound.playDataBeep();

        const extractedPlugin = await parseMKWiiWBFSFile(file);
        const updated = saveDriverPlugin(extractedPlugin);
        onUpdatePlugins(updated);
        onSelectPlugin(extractedPlugin);

        setIsParsingWBFS(false);
        sound.playVictory();
      } catch {
        setIsParsingWBFS(false);
      }
    }, 900);
  };

  const handleUploadCustomTPL = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const [p64, p32] = await Promise.all([
        encodeImageToTPLDataUrl(file, 64, tplFormat),
        encodeImageToTPLDataUrl(file, 32, tplFormat),
      ]);
      setTpl64Preview(p64);
      setTpl32Preview(p32);
      sound.playClick();
    } catch {
      // ignore invalid image
    }
    e.target.value = '';
  };

  const handleCreatePlugin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPluginName.trim()) return;

    const riiBase = getRiiModelById(baseModelId);
    const customCharKey = `custom_${baseModelId}_${Date.now()}`;

    if (tpl64Preview || tpl32Preview) {
      saveDirectTPLDataUrls(customCharKey, tpl64Preview, tpl32Preview, tplFormat);
    }

    const newPlugin: DriverPlugin = {
      id: 'custom_' + Date.now(),
      characterId: tpl64Preview ? customCharKey : riiBase.id,
      name: newPluginName.trim(),
      title: newPluginTitle.trim() || `${riiBase.vehicleName} Custom`,
      avatarUrl: tpl64Preview || riiBase.textureFile,
      primaryColor,
      bio: newPluginBio.trim() || `Personaje basado en el modelo 3D ${riiBase.id}.json con TPL personalizado.`,
      minVersion,
      mkwiiSource: true,
      mkwiiVehicle: riiBase.vehicleName,
      stats: {
        speed: speedStat,
        grip: gripStat,
        retention: retentionStat,
        craneSpeed: 88,
        torque: 88,
      },
      customScript,
      isCustom: true,
    };

    const updatedList = saveDriverPlugin(newPlugin);
    onUpdatePlugins(updatedList);
    onSelectPlugin(newPlugin);
    setIsCreating(false);
    setTpl64Preview('');
    setTpl32Preview('');
    sound.playVictory();
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported: DriverPlugin = JSON.parse(event.target?.result as string);
        if (imported && imported.name && imported.stats) {
          imported.id = 'imported_' + Date.now();
          imported.isCustom = true;
          const updated = saveDriverPlugin(imported);
          onUpdatePlugins(updated);
          onSelectPlugin(imported);
          sound.playClick();
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 select-none">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-4xl w-full p-6 shadow-2xl flex flex-col gap-5 text-slate-100 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-500/40 rounded-2xl text-amber-400">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">Creador de Personajes & Plugins (JSON + TPL)</h2>
              <p className="text-xs text-slate-400">
                Crea corredores usando los modelos 3D RiiStudio (.json/.bin) y retratos TPL 64×64 / 32×32
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="px-3.5 py-2 bg-indigo-600/30 hover:bg-indigo-600/40 border border-indigo-500/50 text-indigo-300 text-xs font-bold rounded-xl cursor-pointer transition-all flex items-center gap-1.5 whitespace-nowrap">
              <Disc className="w-3.5 h-3.5 text-indigo-400" /> Importar .SZS / WBFS
              <input type="file" accept=".wbfs,.iso,.szs" onChange={handleImportWBFS} className="hidden" />
            </label>

            <label className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 border border-slate-700 whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" /> .truckerplugin
              <input type="file" accept=".json,.truckerplugin" onChange={handleImportFile} className="hidden" />
            </label>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {isParsingWBFS && (
          <div className="p-4 bg-indigo-950/80 border border-indigo-500/50 rounded-2xl flex items-center gap-3 text-indigo-200 text-xs font-mono">
            <Disc className="w-5 h-5 text-indigo-400 animate-spin shrink-0" />
            <span>{wbfsStatusMsg}</span>
          </div>
        )}

        {isCreating ? (
          <form onSubmit={handleCreatePlugin} className="flex flex-col gap-4 bg-slate-950/80 p-5 rounded-2xl border border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                <UserPlus className="w-4 h-4" /> Nuevo Personaje basado en RiiStudio JSON
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRandomizeForm}
                  className="px-3 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 rounded-lg text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5" /> Rellenar Aleatorio
                </button>
                <span className="text-[11px] font-mono text-slate-400">Modelo 3D: {baseModelId}.json</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs text-slate-400 font-medium">Modelo Base 3D (JSON/BIN)</label>
                <select
                  value={baseModelId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setBaseModelId(id);
                    const info = getRiiModelById(id);
                    setPrimaryColor(info.primaryColor);
                  }}
                  className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                >
                  {MKWII_ROSTER.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.id}.json)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 font-medium">Nombre del Personaje</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Turbo Nova GP"
                  value={newPluginName}
                  onChange={(e) => setNewPluginName(e.target.value)}
                  className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 font-medium">Vehículo & Color de Kart</label>
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="text"
                    placeholder="Ej: Flame Runner"
                    value={newPluginTitle}
                    onChange={(e) => setNewPluginTitle(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-900 cursor-pointer shrink-0"
                    title="Color del Kart"
                  />
                </div>
              </div>
            </div>

            {/* TPL Texture0 Upload Section (64x64 + 32x32) */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {tpl64Preview ? (
                  <img src={tpl64Preview} alt="TPL 64x64" className="w-16 h-16 rounded-xl border border-white/50 object-contain bg-slate-950" />
                ) : (
                  <TPLPortrait characterId={baseModelId} size={64} alt={baseModelId} className="w-16 h-16 rounded-xl border border-white/40 bg-slate-950" />
                )}
                {tpl32Preview ? (
                  <img src={tpl32Preview} alt="TPL 32x32" className="w-8 h-8 rounded-md border border-white/50 object-contain bg-slate-950" />
                ) : (
                  <TPLPortrait characterId={baseModelId} size={32} alt={baseModelId} className="w-8 h-8 rounded-md border border-white/40 bg-slate-950" />
                )}
                <div className="text-xs">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-sky-400" /> Retrato TPL (64×64 & 32×32)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Conserva el PNG original con transparencia RGB5A3 o usa el render 3D del JSON.
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={tplFormat}
                  onChange={(e) => setTplFormat(e.target.value as TPLColorFormat)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-slate-200"
                >
                  <option value="RGB5A3">RGB5A3 (Original)</option>
                  <option value="CMPR">CMPR</option>
                </select>
                <label className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-lg cursor-pointer flex items-center gap-1.5 whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" /> Subir Texture0 PNG
                  <input type="file" accept="image/png,image/*" onChange={handleUploadCustomTPL} className="hidden" />
                </label>
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400 font-medium">Descripción</label>
              <textarea
                rows={2}
                placeholder="Descripción del personaje y estilo de manejo..."
                value={newPluginBio}
                onChange={(e) => setNewPluginBio(e.target.value)}
                className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-3 gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
              <div>
                <div className="flex justify-between text-[11px] font-mono text-slate-300 tabular-nums">
                  <span>Velocidad</span>
                  <span>{speedStat}</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="100"
                  value={speedStat}
                  onChange={(e) => setSpeedStat(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-mono text-slate-300 tabular-nums">
                  <span>Manejo</span>
                  <span>{gripStat}</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="100"
                  value={gripStat}
                  onChange={(e) => setGripStat(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-mono text-slate-300 tabular-nums">
                  <span>Drift</span>
                  <span>{retentionStat}</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="100"
                  value={retentionStat}
                  onChange={(e) => setRetentionStat(Number(e.target.value))}
                  className="w-full accent-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400 font-medium flex items-center gap-1">
                <Code className="w-3.5 h-3.5 text-amber-400" /> Script de Atributos
              </label>
              <textarea
                rows={2}
                value={customScript}
                onChange={(e) => setCustomScript(e.target.value)}
                className="w-full mt-1 bg-slate-950 font-mono text-[11px] text-emerald-400 border border-slate-800 rounded-xl p-2.5 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold whitespace-nowrap"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold shadow-lg whitespace-nowrap"
              >
                Guardar Personaje
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <span className="text-xs font-bold text-slate-400">
                Personajes y Plugins ({plugins.length})
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleInstantRandomCharacter}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Shuffle className="w-4 h-4" /> Crear Aleatorio
                </button>
                <button
                  onClick={() => setIsCreating(true)}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-1.5 whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4" /> Crear Personaje (JSON + TPL)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {plugins.map((plugin) => {
                const isSelected = plugin.id === selectedPluginId;
                return (
                  <div
                    key={plugin.id}
                    onClick={() => {
                      onSelectPlugin(plugin);
                      sound.playClick();
                    }}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-400 ring-1 ring-amber-400/50'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <TPLPortrait
                        characterId={plugin.characterId || 'mb_mii_m'}
                        size={64}
                        alt={plugin.name}
                        className="w-14 h-14 rounded-xl border border-amber-400/50 shadow-md"
                      />

                      <div className="flex flex-col min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-bold text-sm text-white truncate">{plugin.name}</span>
                          {isSelected && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                        </div>
                        <span className="text-[11px] text-amber-400/90 font-medium truncate">{plugin.title}</span>
                        <span className="text-[11px] text-slate-400 line-clamp-2 mt-1">{plugin.bio}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-slate-900 p-2 rounded-xl text-[11px] font-mono text-slate-300 tabular-nums">
                      <div>
                        <span className="text-slate-500 block text-[10px]">Vel.</span>
                        <span className="font-bold text-amber-400">{plugin.stats.speed}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Manejo</span>
                        <span className="font-bold text-emerald-400">{plugin.stats.grip}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Drift</span>
                        <span className="font-bold text-cyan-400">{plugin.stats.retention}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <span className="font-mono text-slate-500">ID: {plugin.characterId || 'mb_mii_m'}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          exportPluginAsJSON(plugin);
                        }}
                        className="text-slate-400 hover:text-amber-300 flex items-center gap-1 font-medium whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" /> Exportar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
