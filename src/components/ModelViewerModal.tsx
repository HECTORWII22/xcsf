import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  MKWII_ROSTER,
  RiiStudioModelInfo,
  buildComposite3DKart,
  buildRiiStudioCharacterMesh,
  loadGLTFModel,
} from '../game/RiiStudioLoader';
import {
  TPLColorFormat,
  downloadTPLPng,
  getTPLArchiveMapping,
  hasCustomTPLOverride,
  replaceTPLTexture0,
  resetTPLOverride,
} from '../game/tplSystem';
import { TPLPortrait } from './TPLPortrait';
import { sound } from '../game/audio';
import { X, Disc, RotateCw, Check, Upload, Layers, Download, RotateCcw, Image as ImageIcon, Box } from 'lucide-react';

interface ModelViewerModalProps {
  onClose: () => void;
  onSelectCharacter: (model: RiiStudioModelInfo) => void;
  activeModelId?: string;
}

export const ModelViewerModal: React.FC<ModelViewerModalProps> = ({
  onClose,
  onSelectCharacter,
  activeModelId = 'mb_mii_m',
}) => {
  const [selectedModel, setSelectedModel] = useState<RiiStudioModelInfo>(
    MKWII_ROSTER.find((m) => m.id === activeModelId) || MKWII_ROSTER[0]
  );
  const [hubertShaderActive, setHubertShaderActive] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'KART' | 'CHARACTER'>('KART');
  const [customGlbUrl, setCustomGlbUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'3D_PREVIEW' | 'TPL_EDITOR' | 'FILES_INSPECTOR'>('3D_PREVIEW');
  const [tplFormat, setTplFormat] = useState<TPLColorFormat>('RGB5A3');
  const [tplStatus, setTplStatus] = useState<string>('');
  const [isLoadingMesh, setIsLoadingMesh] = useState<boolean>(false);

  const canvasRef = useRef<HTMLDivElement>(null);

  // Setup 3D Canvas Preview
  useEffect(() => {
    if (!canvasRef.current || activeTab !== '3D_PREVIEW') return;

    const container = canvasRef.current;
    const width = container.clientWidth || 440;
    const height = container.clientHeight || 360;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    if (viewMode === 'KART') {
      camera.position.set(2.4, 2.1, 3.8);
      camera.lookAt(0, 0.85, 0);
    } else {
      camera.position.set(0.9, 1.35, 2.75);
      camera.lookAt(0, 0.85, 0);
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 3-Point Studio Rig
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.3);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.1);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.0);
    rimLight.position.set(-4, 4, -5);
    scene.add(rimLight);

    // Turntable Base & Grid
    const grid = new THREE.GridHelper(10, 20, 0x0284c7, 0x1e293b);
    grid.position.y = 0;
    scene.add(grid);

    const displayRoot = new THREE.Group();
    scene.add(displayRoot);

    let disposed = false;

    const loadDisplayObject = async () => {
      setIsLoadingMesh(true);
      try {
        if (customGlbUrl) {
          const gltfScene = await loadGLTFModel(customGlbUrl);
          if (!disposed) {
            const box = new THREE.Box3().setFromObject(gltfScene);
            const size = new THREE.Vector3();
            box.getSize(size);
            const s = size.y > 0.01 ? 1.8 / size.y : 1;
            gltfScene.scale.setScalar(s);
            displayRoot.add(gltfScene);
          }
        } else if (viewMode === 'KART') {
          const kart = buildComposite3DKart(selectedModel, {
            useHubertShader: hubertShaderActive,
          });
          if (!disposed) displayRoot.add(kart);
        } else {
          const charMesh = await buildRiiStudioCharacterMesh(selectedModel.id, {
            pose: 'stand',
            useHubertShader: hubertShaderActive,
            targetHeight: 1.75,
            isLado: selectedModel.id === 'lado_dog' || selectedModel.name.toLowerCase().includes('lado'),
          });
          if (!disposed) displayRoot.add(charMesh);
        }
      } catch (err) {
        console.warn('Error rendering 3D model preview:', err);
      } finally {
        if (!disposed) setIsLoadingMesh(false);
      }
    };

    void loadDisplayObject();

    // Mouse & Touch Turntable Rotation
    let isDragging = false;
    let prevMouseX = 0;
    let autoRotate = true;

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      autoRotate = false;
      prevMouseX = e.clientX;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      displayRoot.rotation.y += (e.clientX - prevMouseX) * 0.015;
      prevMouseX = e.clientX;
    };
    const onMouseUp = () => {
      isDragging = false;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDragging = true;
        autoRotate = false;
        prevMouseX = e.touches[0].clientX;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!isDragging || e.touches.length !== 1) return;
      displayRoot.rotation.y += (e.touches[0].clientX - prevMouseX) * 0.015;
      prevMouseX = e.touches[0].clientX;
    };
    const onTouchEnd = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    dom.addEventListener('touchstart', onTouchStart);
    window.addEventListener('touchmove', onTouchMove);
    window.addEventListener('touchend', onTouchEnd);

    let animId = 0;
    let timerId = 0;
    const animate = () => {
      if (disposed) return;
      if (autoRotate) {
        displayRoot.rotation.y += 0.01;
      }
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          if (!disposed) animId = requestAnimationFrame(animate);
        }, 60);
      } else {
        animId = requestAnimationFrame(animate);
      }
    };
    animId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      clearTimeout(timerId);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      dom.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      renderer.dispose();
      if (container.contains(dom)) {
        container.removeChild(dom);
      }
    };
  }, [selectedModel, activeTab, hubertShaderActive, viewMode, customGlbUrl]);

  const handleSelect = (model: RiiStudioModelInfo) => {
    sound.playClick();
    setCustomGlbUrl(null);
    setSelectedModel(model);
    setTplStatus('');
  };

  const handleApplyCharacter = () => {
    sound.playVictory();
    onSelectCharacter(selectedModel);
    onClose();
  };

  const handleUploadGLTF = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomGlbUrl(url);
    sound.playVictory();
  };

  const handleReplaceTPL = async (e: React.ChangeEvent<HTMLInputElement>, sizeMode: 'both' | 64 | 32) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await replaceTPLTexture0(selectedModel.id, file, sizeMode, tplFormat);
      sound.playVictory();
      setTplStatus(
        `Texture0 reemplazado en ${selectedModel.id} (${sizeMode === 'both' ? '64x64 + 32x32' : `${sizeMode}x${sizeMode}`}, ${tplFormat}).`
      );
    } catch {
      setTplStatus('Error al decodificar el archivo PNG.');
    }
    e.target.value = '';
  };

  const tplMeta = getTPLArchiveMapping(selectedModel.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/90 select-none">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-5xl w-full p-5 sm:p-6 shadow-2xl flex flex-col gap-4 text-slate-100 max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <TPLPortrait
              characterId={selectedModel.id}
              size={64}
              alt={selectedModel.name}
              className="w-11 h-11 rounded-xl border border-slate-600"
            />
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                Estudio 3D RiiStudio & Editor TPL
              </h2>
              <p className="text-xs text-slate-400">
                27 modelos JSON/BIN · 145 texturas PNG · Íconos TPL 64×64 y 32×32
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800">
              <button
                onClick={() => setActiveTab('3D_PREVIEW')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === '3D_PREVIEW' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Box className="w-3.5 h-3.5" /> Visor 3D
              </button>
              <button
                onClick={() => setActiveTab('TPL_EDITOR')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === 'TPL_EDITOR' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" /> Editor TPL
              </button>
              <button
                onClick={() => setActiveTab('FILES_INSPECTOR')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === 'FILES_INSPECTOR' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> JSON / BIN
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {activeTab === '3D_PREVIEW' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 flex-1 min-h-0 overflow-hidden">
            {/* 3D Viewport (7 Cols) */}
            <div className="md:col-span-7 flex flex-col gap-2.5 min-h-[300px]">
              <div className="relative flex-1 bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden flex items-center justify-center">
                <div ref={canvasRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

                <div className="absolute top-3 left-3 bg-slate-900/90 px-3 py-1 rounded-lg border border-slate-700 text-[11px] font-semibold text-sky-300">
                  {selectedModel.id}.json · {viewMode === 'KART' ? 'En Kart' : 'De Pie'}
                </div>

                {isLoadingMesh && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-xs font-semibold text-sky-300">
                    Decodificando malla RBUF...
                  </div>
                )}

                <div className="absolute bottom-3 right-3 bg-slate-900/85 px-2.5 py-1 rounded-lg text-[11px] text-slate-400 flex items-center gap-1">
                  <RotateCw className="w-3 h-3" /> Arrastra para rotar
                </div>
              </div>

              {/* Viewport Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setViewMode(viewMode === 'KART' ? 'CHARACTER' : 'KART')}
                    className="px-3 py-1.5 rounded-lg font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 whitespace-nowrap"
                  >
                    Vista: {viewMode === 'KART' ? 'En Kart' : 'Solo Personaje'}
                  </button>
                  <button
                    onClick={() => setHubertShaderActive(!hubertShaderActive)}
                    className={`px-3 py-1.5 rounded-lg font-semibold border whitespace-nowrap ${
                      hubertShaderActive
                        ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    {hubertShaderActive ? 'Shader Hubert Cel' : 'RTX PBR Realista'}
                  </button>
                </div>

                <label className="text-slate-300 hover:text-white cursor-pointer flex items-center gap-1.5 text-xs underline whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" /> Cargar .GLB
                  <input type="file" accept=".glb,.gltf" onChange={handleUploadGLTF} className="hidden" />
                </label>
              </div>
            </div>

            {/* Roster & Stats (5 Cols) */}
            <div className="md:col-span-5 flex flex-col gap-3 min-h-0 overflow-hidden">
              <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
                <span>Personajes Driver.szs ({MKWII_ROSTER.length})</span>
                <span className="font-mono text-sky-400">ID: {selectedModel.id}</span>
              </div>

              <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-3 gap-2 max-h-[260px]">
                {MKWII_ROSTER.map((item) => {
                  const isSelected = selectedModel.id === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelect(item)}
                      className={`p-2 rounded-xl border text-left transition-all flex flex-col items-center gap-1.5 ${
                        isSelected
                          ? 'bg-sky-950/70 border-sky-400 ring-1 ring-sky-400'
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <TPLPortrait
                        characterId={item.id}
                        size={64}
                        alt={item.name}
                        className="w-12 h-12 rounded-lg border border-white/25"
                      />
                      <span className="text-[11px] font-semibold text-slate-100 truncate w-full text-center">
                        {item.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Model Stats */}
              <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-white block">{selectedModel.name}</span>
                    <span className="text-[11px] text-slate-400">{selectedModel.vehicleName} · {selectedModel.weightClass}</span>
                  </div>
                  <span className="font-mono tabular-nums text-sky-400 font-bold">#{selectedModel.number}</span>
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                  {[
                    ['Velocidad', selectedModel.stats.speed, 'bg-cyan-400'],
                    ['Drift', selectedModel.stats.drift, 'bg-amber-400'],
                    ['Mini-Turbo', selectedModel.stats.miniTurbo, 'bg-emerald-400'],
                    ['Manejo', selectedModel.stats.handling, 'bg-indigo-400'],
                  ].map(([label, val, barColor]) => (
                    <div key={String(label)}>
                      <div className="flex justify-between text-slate-400 tabular-nums">
                        <span>{label}</span>
                        <span className="text-slate-200 font-mono">{val}</span>
                      </div>
                      <div className="h-1 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                        <div className={`h-full ${barColor}`} style={{ width: `${val}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleApplyCharacter}
                  className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-xl shadow-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Check className="w-4 h-4" /> Usar en la Carrera
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'TPL_EDITOR' && (
          <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-5 pr-1">
            {/* Character ID Selector */}
            <div className="md:col-span-4 bg-slate-950/70 border border-slate-800 rounded-2xl p-3 flex flex-col gap-2 max-h-[420px]">
              <span className="text-xs font-bold text-slate-300">Mapeo por CHARACTER-ID</span>
              <div className="overflow-y-auto space-y-1.5 pr-1">
                {MKWII_ROSTER.map((item) => {
                  const isSel = item.id === selectedModel.id;
                  const customized = hasCustomTPLOverride(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelect(item)}
                      className={`w-full p-2 rounded-xl border flex items-center justify-between text-left text-xs ${
                        isSel
                          ? 'bg-sky-950/70 border-sky-400 text-white'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TPLPortrait
                          characterId={item.id}
                          size={32}
                          alt={item.name}
                          className="w-8 h-8 rounded-lg border border-white/25"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{item.name}</div>
                          <div className="text-[10px] font-mono text-slate-400">{item.id}</div>
                        </div>
                      </div>
                      {customized && (
                        <span className="text-[10px] font-mono text-emerald-400 shrink-0">Custom</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* BrawlCrate-style Texture0 Replacement Panel */}
            <div className="md:col-span-8 bg-slate-950/70 border border-slate-800 rounded-2xl p-4 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Texture0 TPL · {selectedModel.name} ({selectedModel.id})
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Archivos .szs vinculados: {tplMeta.szsContainers.join(' · ')}
                  </p>
                </div>

                {/* Color Format Selector (RGB5A3 protected PNG vs CMPR) */}
                <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800 text-xs">
                  {(['RGB5A3', 'CMPR'] as TPLColorFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      onClick={() => setTplFormat(fmt)}
                      title={fmt === 'RGB5A3' ? 'Conserva el PNG original con transparencia RGB5A3' : 'Compresión 1-bit alpha CMPR'}
                      className={`px-2.5 py-1 rounded-md font-mono font-semibold ${
                        tplFormat === fmt ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {fmt === 'RGB5A3' ? 'RGB5A3 (Original)' : fmt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dual Resolution Preview: 64x64 and 32x32 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 64x64 Menu Portrait */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col items-center gap-3 text-center">
                  <div className="text-xs font-bold text-sky-300">64×64 px · Selección & Menús</div>
                  <TPLPortrait
                    characterId={selectedModel.id}
                    size={64}
                    alt={`${selectedModel.name} 64x64`}
                    className="w-16 h-16 rounded-xl border-2 border-white shadow-lg"
                  />
                  <div className="text-[10px] font-mono text-slate-400 break-all">{tplMeta.tpl64Path}</div>
                  <div className="flex items-center gap-2 w-full">
                    <label className="flex-1 py-2 px-3 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-lg cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" /> Reemplazar 64×64
                      <input type="file" accept="image/png,image/*" onChange={(e) => handleReplaceTPL(e, 64)} className="hidden" />
                    </label>
                    <button
                      onClick={() => downloadTPLPng(selectedModel.id, 64)}
                      className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700"
                      title="Exportar PNG 64x64"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 32x32 Minimap / Standings / Results */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col items-center gap-3 text-center">
                  <div className="text-xs font-bold text-amber-300">32×32 px · Minimapa & Resultados</div>
                  <div className="h-16 flex items-center justify-center">
                    <TPLPortrait
                      characterId={selectedModel.id}
                      size={32}
                      alt={`${selectedModel.name} 32x32`}
                      className="w-8 h-8 rounded-md border border-white shadow-md"
                    />
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 break-all">{tplMeta.tpl32Path}</div>
                  <div className="flex items-center gap-2 w-full">
                    <label className="flex-1 py-2 px-3 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded-lg cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" /> Reemplazar 32×32
                      <input type="file" accept="image/png,image/*" onChange={(e) => handleReplaceTPL(e, 32)} className="hidden" />
                    </label>
                    <button
                      onClick={() => downloadTPLPng(selectedModel.id, 32)}
                      className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700"
                      title="Exportar PNG 32x32"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Sync both across all .szs */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="py-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl cursor-pointer flex items-center gap-1.5 whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" /> Reemplazar Ambos (64×64 y 32×32 en todos los .szs)
                  <input type="file" accept="image/png,image/*" onChange={(e) => handleReplaceTPL(e, 'both')} className="hidden" />
                </label>

                {hasCustomTPLOverride(selectedModel.id) && (
                  <button
                    onClick={() => {
                      resetTPLOverride(selectedModel.id);
                      setTplStatus(`TPL de ${selectedModel.id} restaurado al render 3D original del JSON.`);
                    }}
                    className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Restaurar 3D
                  </button>
                )}
              </div>

              {tplStatus && (
                <div className="text-xs text-emerald-300 font-medium bg-emerald-950/60 border border-emerald-500/40 rounded-xl px-3 py-2">
                  {tplStatus}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'FILES_INSPECTOR' && (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800 text-xs space-y-3">
              <div className="flex items-center gap-2 text-sky-400 font-bold">
                <Disc className="w-4 h-4" />
                <span>Pipeline Real RiiStudio (Driver.szs JSON + RBUF BIN + PNG)</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                Cada personaje se decodifica directamente en tiempo real desde los archivos binarios y JSON de RiiStudio en{' '}
                <span className="font-mono text-sky-300">/assets/mkwii_pack/modelos_json/</span>:
              </p>
              <ul className="list-disc list-inside space-y-1.5 text-slate-400">
                <li>
                  <strong className="text-white">*.json:</strong> Jerarquía de huesos en orden ZYX, matrices de skinning simples y múltiples, materiales GX y llamadas <span className="font-mono">draw_calls</span>.
                </li>
                <li>
                  <strong className="text-white">*.bin (RBUF):</strong> Buffers de vértices Float32LE, normales, UVs y tiras de triángulos (<span className="font-mono">TRIANGLES</span> / <span className="font-mono">TRIANGLE_STRIP</span>).
                </li>
                <li>
                  <strong className="text-white">texturas_png/*.png:</strong> 145 texturas mapeadas por material y sampler, más generación automática de retratos TPL en 64×64 y 32×32 px.
                </li>
              </ul>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800">
                <span className="font-bold text-slate-200">27 Modelos Activos:</span>
                <p className="text-[11px] text-slate-400 mt-1 font-mono leading-relaxed">
                  {MKWII_ROSTER.map((m) => m.id).join(', ')}
                </p>
              </div>

              <div className="bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800">
                <span className="font-bold text-slate-200">Sistema TPL Integrado:</span>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Los retratos 64×64 aparecen en el selector y menú principal; los de 32×32 aparecen en el minimapa lateral, tabla de posiciones en vivo y resultados finales.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
