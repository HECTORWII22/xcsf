/**
 * Kart 3D GP - Glossy Arcade Main Menu Hub, Character/Course Configurator & Friend Roster
 * Features curved white-scanline header/footer bars, 4 metallic blue mode cards,
 * dark-scanline golden-framed 64x64 TPL roster & circuit selector, and 3D RiiStudio spotlight.
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DriverLicense, DriverPlugin, EngineCC, GameMode, LevelConfig, TruckConfig } from '../game/types';
import {
  CUP_EMBLEMS,
  ENGINE_CLASSES,
  ENGINE_CLASS_ORDER,
  GAME_MODES,
  getLicenseStarRank,
  getTimeTrialRecord,
} from '../game/licenses';
import { buildComposite3DKart, getRiiModelById } from '../game/RiiStudioLoader';
import { prewarmRosterTPLs } from '../game/tplSystem';
import { downloadGodotProjectZip, downloadGitHubIndexHtml } from '../game/godotExporter';
import { TPLPortrait } from './TPLPortrait';
import { FriendRosterView } from './FriendRosterView';
import { TrackMinimap } from './TrackMinimap';
import { sound } from '../game/audio';
import {
  Play,
  Sparkles,
  FileImage,
  MapPin,
  Car,
  UserPlus,
  Users,
  Layers,
  Gauge,
  Shuffle,
  ShieldCheck,
  Zap,
  Globe2,
  Trophy,
  ArrowLeft,
  Timer,
  Flame,
  Wifi,
  Download,
} from 'lucide-react';

type MenuView = 'HUB' | 'GP_SETUP' | 'FRIENDS';
type SetupSubTab = 'DRIVERS' | 'COURSES';

interface TitleScreenProps {
  levels: LevelConfig[];
  trucks: TruckConfig[];
  plugins: DriverPlugin[];
  selectedLevel: LevelConfig;
  selectedTruck: TruckConfig;
  selectedDriver: DriverPlugin;
  activeLicense: DriverLicense;
  selectedCC: EngineCC;
  selectedGameMode: GameMode;
  rtxEnabled: boolean;
  targetFps: number;
  onSelectLevel: (level: LevelConfig) => void;
  onSelectTruck: (truck: TruckConfig) => void;
  onSelectDriver: (driver: DriverPlugin) => void;
  onSelectCC: (cc: EngineCC) => void;
  onSelectGameMode: (mode: GameMode) => void;
  onToggleRTX: () => void;
  onChangeTargetFps: (fps: number) => void;
  onStartGame: () => void;
  onOpenUSBModal: () => void;
  onOpenPluginModal: () => void;
  onOpenActualizmModal: () => void;
  onOpenModelViewer: () => void;
  onOpenLicenseModal: () => void;
  onCreateRandomDriver: () => void;
  isPatchInstalled: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  levels,
  trucks,
  plugins,
  selectedLevel,
  selectedTruck,
  selectedDriver,
  activeLicense,
  selectedCC,
  selectedGameMode,
  rtxEnabled,
  targetFps,
  onSelectLevel,
  onSelectTruck,
  onSelectDriver,
  onSelectCC,
  onSelectGameMode,
  onToggleRTX,
  onChangeTargetFps,
  onStartGame,
  onOpenUSBModal,
  onOpenPluginModal,
  onOpenActualizmModal,
  onOpenModelViewer,
  onOpenLicenseModal,
  onCreateRandomDriver,
  isPatchInstalled,
}) => {
  const [menuView, setMenuView] = useState<MenuView>('HUB');
  const [setupTab, setSetupTab] = useState<SetupSubTab>('DRIVERS');
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const [isLoading3D, setIsLoading3D] = useState<boolean>(true);

  const activeCharId = selectedDriver.characterId || 'mb_mii_m';
  const baseModelInfo = getRiiModelById(activeCharId);
  const starRank = getLicenseStarRank(activeLicense);
  const activeModeSpec = GAME_MODES.find((m) => m.id === selectedGameMode) || GAME_MODES[0];
  const savedTimeTrialBest = getTimeTrialRecord(selectedLevel.id, selectedCC);

  // Prewarm 64x64 and 32x32 TPL 3D headshots for all menu pilots
  useEffect(() => {
    const ids = Array.from(
      new Set(plugins.map((p) => p.characterId).filter((id): id is string => Boolean(id)))
    );
    if (ids.length > 0) {
      prewarmRosterTPLs(ids);
    }
  }, [plugins]);

  // Lightweight live 3D RiiStudio preview of the selected character + kart
  useEffect(() => {
    if (menuView !== 'GP_SETUP') return;
    const container = previewContainerRef.current;
    if (!container) return;

    let cancelled = false;
    let rafId = 0;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 220;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c0e14');

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(2.9, 1.9, 3.4);
    camera.lookAt(0, 0.75, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = rtxEnabled ? 1.18 : 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    pmrem.dispose();
    scene.environment = rtxEnabled ? envTex : null;

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, rtxEnabled ? 1.1 : 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, rtxEnabled ? 2.4 : 1.7);
    keyLight.position.set(4, 7, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, rtxEnabled ? 1.45 : 0.7);
    rimLight.position.set(-4, 3, -4);
    scene.add(rimLight);

    const discGeo = new THREE.CylinderGeometry(1.75, 1.95, 0.14, 36);
    const discMat = new THREE.MeshPhysicalMaterial({
      color: 0x111827,
      roughness: 0.2,
      metalness: 0.7,
      clearcoat: rtxEnabled ? 0.9 : 0.1,
      envMapIntensity: rtxEnabled ? 1.8 : 0.6,
    });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.y = -0.07;
    disc.receiveShadow = true;
    scene.add(disc);

    const ringGeo = new THREE.RingGeometry(1.62, 1.72, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: selectedDriver.primaryColor || baseModelInfo.primaryColor || '#facc15',
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    scene.add(ring);

    const kartHolder = new THREE.Group();
    scene.add(kartHolder);

    setIsLoading3D(true);
    const kartMesh = buildComposite3DKart(baseModelInfo, {
      useHubertShader: !rtxEnabled,
      tintColor: selectedDriver.primaryColor || baseModelInfo.primaryColor,
      onModelReady: () => {
        if (!cancelled) setIsLoading3D(false);
      },
    });
    kartMesh.scale.setScalar(0.92);
    kartHolder.add(kartMesh);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 220;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let lastTime = performance.now();
    let lastRender = 0;
    const animate = (now: number) => {
      if (cancelled) return;
      rafId = requestAnimationFrame(animate);
      if (targetFps < 120 && lastRender > 0 && now - lastRender < 1000 / targetFps - 1.5) {
        return;
      }
      lastRender = now;
      const dt = Math.min(1.0, (now - lastTime) / 1000);
      lastTime = now;
      kartHolder.rotation.y += dt * 0.65;
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      envTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      renderer.dispose();
    };
  }, [menuView, activeCharId, selectedDriver.primaryColor, baseModelInfo.id, baseModelInfo.primaryColor, rtxEnabled, targetFps]);

  const headerTitle =
    menuView === 'HUB'
      ? 'Menú Principal'
      : menuView === 'FRIENDS'
      ? 'Lista de Amigos'
      : setupTab === 'DRIVERS'
      ? 'Pilotos'
      : 'Circuitos y Karts';

  const isCourseAccent = menuView === 'GP_SETUP' && setupTab === 'COURSES';

  return (
    <div className="fixed inset-0 z-40 bg-[repeating-linear-gradient(0deg,#f1f5f9_0px,#f1f5f9_2px,#e2e8f0_2px,#e2e8f0_4px)] text-slate-900 overflow-y-auto select-none flex flex-col">
      {/* Curved White Scanline Top Header Bar */}
      <header
        className={`relative bg-[repeating-linear-gradient(0deg,#ffffff_0px,#ffffff_2px,#eef2f7_2px,#eef2f7_4px)] border-b-4 shadow-md px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 transition-colors ${
          isCourseAccent ? 'border-amber-500' : 'border-indigo-400'
        }`}
      >
        {/* Top-Right Checkered Racing Accent */}
        <div
          className={`hidden sm:block absolute top-0 right-0 w-24 h-4 opacity-40 ${
            isCourseAccent
              ? 'bg-[repeating-conic-gradient(#f59e0b_0_90deg,#ffffff_90deg_180deg)]'
              : 'bg-[repeating-conic-gradient(#6366f1_0_90deg,#ffffff_90deg_180deg)]'
          } [background-size:10px_10px]`}
        />

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              sound.playClick();
              setMenuView('HUB');
            }}
            className="px-2.5 py-1 rounded-xl bg-gradient-to-b from-slate-100 to-slate-300 border border-slate-400 shadow-sm flex items-center gap-1.5 hover:brightness-105 transition"
          >
            <span className="w-6 h-6 rounded-lg bg-sky-500 text-white font-black text-xs flex items-center justify-center shadow">
              GP
            </span>
            <span className="font-black text-sm tracking-tight text-slate-800">REJH_KART</span>
          </button>

          <h1 className="text-lg sm:text-2xl font-black tracking-tight text-slate-600">
            {headerTitle}
          </h1>

          {/* Quick View Switcher Pills (Visible on all screen sizes) */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-200/85 p-1 rounded-xl border border-slate-300">
            <button
              onClick={() => {
                sound.playClick();
                setMenuView('HUB');
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                menuView === 'HUB'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Inicio
            </button>
            <button
              onClick={() => {
                sound.playClick();
                setMenuView('GP_SETUP');
                setSetupTab('DRIVERS');
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                menuView === 'GP_SETUP' && setupTab === 'DRIVERS'
                  ? 'bg-slate-900 text-amber-300 shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pilotos
            </button>
            <button
              onClick={() => {
                sound.playClick();
                setMenuView('GP_SETUP');
                setSetupTab('COURSES');
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                menuView === 'GP_SETUP' && setupTab === 'COURSES'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Circuitos
            </button>
            <button
              onClick={() => {
                sound.playClick();
                setMenuView('FRIENDS');
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                menuView === 'FRIENDS'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Amigos
            </button>
          </div>
        </div>

        {/* Right Utility Cluster: RTX Toggle + FPS 1..120 + Random Driver + License Settings Pill */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-700 text-white shadow">
            <span className="text-[10px] font-black text-cyan-300 tabular-nums whitespace-nowrap">
              {targetFps} FPS
            </span>
            <input
              type="range"
              min={1}
              max={120}
              value={targetFps}
              onChange={(e) => onChangeTargetFps(Number(e.target.value))}
              className="w-16 sm:w-20 accent-cyan-400 cursor-pointer"
              title="Ajustar FPS (1 FPS hasta 120 FPS)"
            />
            {[120, 60, 30, 1].map((fpsVal) => (
              <button
                key={fpsVal}
                onClick={() => {
                  sound.playClick();
                  onChangeTargetFps(fpsVal);
                }}
                className={`px-1.5 py-0.5 rounded text-[10px] font-black transition-colors ${
                  targetFps === fpsVal
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {fpsVal}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              sound.playClick();
              onToggleRTX();
            }}
            className={`px-3 py-1.5 rounded-xl border text-xs font-black flex items-center gap-1.5 shadow transition-colors whitespace-nowrap ${
              rtxEnabled
                ? 'bg-gradient-to-b from-lime-400 to-emerald-600 border-emerald-200 text-slate-950'
                : 'bg-slate-200 hover:bg-slate-300 border-slate-400 text-slate-700'
            }`}
            title="RTX Realista PBR, Reflejos, Bloom HDR y Sombras"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>RTX {rtxEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={() => {
              sound.playVictory();
              onCreateRandomDriver();
            }}
            className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 shadow transition-colors whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Piloto Aleatorio</span>
            <span className="sm:hidden">Aleatorio</span>
          </button>

          {/* Glossy License Settings Pill (top-right like reference hub) */}
          <button
            onClick={() => {
              sound.playClick();
              onOpenLicenseModal();
            }}
            className="flex items-center gap-2 bg-gradient-to-b from-sky-400 via-blue-600 to-blue-800 hover:brightness-110 border-2 border-white ring-2 ring-sky-400/70 pl-2.5 pr-1.5 py-1 rounded-full shadow-lg text-white transition"
          >
            <div className="text-left leading-tight pl-1">
              <span className="block text-[11px] font-black drop-shadow">
                Licencia: {activeLicense.playerName}
              </span>
              <span className="block text-[10px] font-mono text-amber-300 font-bold">
                {activeLicense.vrPoints} VR {starRank}
              </span>
            </div>
            <TPLPortrait
              characterId={activeLicense.characterId}
              size={32}
              alt={activeLicense.playerName}
              className="w-8 h-8 rounded-full border-2 border-white bg-slate-900"
            />
          </button>
        </div>
      </header>

      {/* MAIN WORKSPACE CONTENT */}
      <main className="flex-1 flex flex-col max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 gap-4">
        {/* VIEW 1: GLOSSY 4-CARD MAIN MENU HUB */}
        {menuView === 'HUB' && (
          <div className="relative flex-1 flex flex-col justify-center gap-5 py-2">
            {/* Subtle Blue Wheel Ring Watermark */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-25">
              <div className="w-72 h-72 sm:w-96 sm:h-96 rounded-full border-[26px] border-sky-400 shadow-[0_0_60px_rgba(56,189,248,0.45)] flex items-center justify-center">
                <span className="text-4xl font-black text-slate-400 tracking-widest">GP</span>
              </div>
            </div>

            {/* Metallic Chrome Title Crest */}
            <div className="relative z-10 text-center space-y-1">
              <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-white/90 border border-indigo-300 shadow-sm text-[11px] font-black uppercase tracking-widest text-indigo-700">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
                <span>{activeModeSpec.name} · {selectedCC} · 60 FPS</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight bg-gradient-to-b from-slate-600 via-slate-800 to-slate-950 bg-clip-text text-transparent drop-shadow-[0_2px_0_rgba(255,255,255,0.9)]">
                REJH_KART 3D GP
              </h2>
            </div>

            {/* 5 Game Modes Quick Selector Bar */}
            <div className="relative z-10 max-w-4xl w-full mx-auto grid grid-cols-2 sm:grid-cols-5 gap-2">
              {GAME_MODES.map((mode) => {
                const isActive = selectedGameMode === mode.id;
                const ModeIcon =
                  mode.id === 'grand_prix'
                    ? Trophy
                    : mode.id === 'vs_race'
                    ? Zap
                    : mode.id === 'time_trial'
                    ? Timer
                    : Flame;
                return (
                  <button
                    key={mode.id}
                    onClick={() => {
                      sound.playClick();
                      onSelectGameMode(mode.id);
                    }}
                    className={`px-3 py-2 rounded-xl border-2 text-left transition-all flex flex-col gap-0.5 ${
                      isActive
                        ? 'bg-gradient-to-b from-sky-500 to-blue-700 border-white ring-2 ring-amber-400 text-white shadow-lg scale-[1.02]'
                        : 'bg-white/90 hover:bg-white border-slate-300 text-slate-800 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <ModeIcon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-amber-300' : 'text-blue-600'}`} />
                      <span
                        className={`text-[9px] font-black px-1.5 py-0.2 rounded ${
                          isActive ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {mode.badge}
                      </span>
                    </div>
                    <span className="text-xs font-black truncate">{mode.name}</span>
                    <span className={`text-[10px] leading-tight line-clamp-1 ${isActive ? 'text-sky-100' : 'text-slate-500'}`}>
                      {mode.subtitle}
                    </span>
                  </button>
                );
              })}

              {/* 5th Mode: Multijugador LAN */}
              <button
                onClick={() => {
                  sound.playClick();
                  onOpenUSBModal();
                }}
                className="col-span-2 sm:col-span-1 px-3 py-2 rounded-xl border-2 border-indigo-400/80 bg-gradient-to-b from-indigo-600 to-indigo-800 hover:brightness-110 text-white text-left transition-all flex flex-col gap-0.5 shadow-md"
              >
                <div className="flex items-center justify-between gap-1">
                  <Wifi className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-emerald-400 text-slate-950">
                    LAN
                  </span>
                </div>
                <span className="text-xs font-black truncate">Multijugador LAN</span>
                <span className="text-[10px] leading-tight text-indigo-100 line-clamp-1">
                  Red local, USB-C y BT P2P
                </span>
              </button>
            </div>

            {/* 4 Glossy Blue Metallic Mode Cards */}
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl w-full mx-auto">
              {/* Card 1: 1 Player Grand Prix / Active Mode Setup */}
              <button
                onClick={() => {
                  sound.playClick();
                  setMenuView('GP_SETUP');
                  setSetupTab('DRIVERS');
                }}
                className="group p-2 rounded-2xl bg-gradient-to-b from-cyan-300 via-blue-600 to-blue-800 border-2 border-white ring-2 ring-blue-400/70 shadow-xl hover:scale-[1.015] active:scale-[0.99] transition-all text-left flex flex-col gap-2"
              >
                <div className="flex items-center justify-between px-2 pt-0.5">
                  <span className="text-lg sm:text-xl font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]">
                    1 Jugador · {activeModeSpec.name}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                    {selectedCC}
                  </span>
                </div>
                <div className="rounded-xl bg-gradient-to-b from-slate-900 to-blue-950 border border-sky-300/60 p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <TPLPortrait
                      characterId={activeCharId}
                      size={64}
                      alt={selectedDriver.name}
                      className="w-14 h-14 rounded-xl border-2 border-amber-400 bg-slate-900 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="block text-sm font-black text-white truncate">
                        {selectedDriver.name}
                      </span>
                      <span className="block text-xs text-sky-300 truncate">
                        {selectedLevel.name}
                      </span>
                      <span className="block text-[10px] text-slate-400 truncate">
                        {selectedGameMode === 'time_trial' && savedTimeTrialBest !== null
                          ? `Récord Crono: ${savedTimeTrialBest}s`
                          : 'Elegir piloto, kart, cilindrada y pista'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <TrackMinimap
                      level={selectedLevel}
                      engineCC={selectedCC}
                      size="sm"
                      className="bg-slate-950/90 border border-sky-400/50 p-1"
                    />
                    <span className="text-2xl font-black text-amber-300 group-hover:translate-x-1 transition-transform">
                      ▶
                    </span>
                  </div>
                </div>
              </button>

              {/* Card 2: Multiplayer 2-4P */}
              <button
                onClick={() => {
                  sound.playClick();
                  onOpenUSBModal();
                }}
                className="group p-2 rounded-2xl bg-gradient-to-b from-cyan-300 via-blue-600 to-blue-800 border-2 border-white ring-2 ring-blue-400/70 shadow-xl hover:scale-[1.015] active:scale-[0.99] transition-all text-left flex flex-col gap-2"
              >
                <div className="flex items-center justify-between px-2 pt-0.5">
                  <span className="text-lg sm:text-xl font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]">
                    Multijugador
                  </span>
                  <Users className="w-5 h-5 text-white drop-shadow" />
                </div>
                <div className="rounded-xl bg-gradient-to-b from-slate-900 to-blue-950 border border-sky-300/60 p-3 grid grid-cols-3 gap-2 text-center">
                  {[
                    { num: '2', label: 'Jugadores', sub: 'USB-C / Split' },
                    { num: '3', label: 'Jugadores', sub: 'Bluetooth P2P' },
                    { num: '4', label: 'Jugadores', sub: 'Red Local' },
                  ].map((slot) => (
                    <div
                      key={slot.num}
                      className="py-1.5 px-1 rounded-lg bg-slate-950/80 border border-sky-400/40"
                    >
                      <span className="block text-lg font-black text-amber-300 leading-none">
                        {slot.num}
                      </span>
                      <span className="block text-[10px] font-bold text-white mt-0.5">
                        {slot.label}
                      </span>
                      <span className="block text-[9px] text-slate-400 truncate">
                        {slot.sub}
                      </span>
                    </div>
                  ))}
                </div>
              </button>

              {/* Card 3: Global Friend Roster */}
              <button
                onClick={() => {
                  sound.playClick();
                  setMenuView('FRIENDS');
                }}
                className="group p-2 rounded-2xl bg-gradient-to-b from-cyan-300 via-blue-600 to-blue-800 border-2 border-white ring-2 ring-blue-400/70 shadow-xl hover:scale-[1.015] active:scale-[0.99] transition-all text-left flex flex-col gap-2"
              >
                <div className="flex items-center justify-between px-2 pt-0.5">
                  <span className="text-lg sm:text-xl font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]">
                    Amigos y Red Mundial
                  </span>
                  <Globe2 className="w-5 h-5 text-emerald-200 drop-shadow" />
                </div>
                <div className="rounded-xl bg-gradient-to-b from-[#071c69] to-[#083358] border border-sky-300/60 p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-sky-500/20 border-2 border-emerald-400/70 flex items-center justify-center shrink-0">
                      <Globe2 className="w-7 h-7 text-emerald-300" />
                    </div>
                    <div>
                      <span className="block text-sm font-black text-white">
                        Carrusel de Amigos Global
                      </span>
                      <span className="block text-[11px] text-sky-200">
                        Códigos de amigo, estados y duelos 1 vs 12
                      </span>
                    </div>
                  </div>
                  <span className="text-xl font-black text-emerald-300 group-hover:translate-x-1 transition-transform">
                    ▶
                  </span>
                </div>
              </button>

              {/* Card 4: Kart 3D Channel & Licenses / Models */}
              <button
                onClick={() => {
                  sound.playClick();
                  onOpenModelViewer();
                }}
                className="group p-2 rounded-2xl bg-gradient-to-b from-cyan-300 via-blue-600 to-blue-800 border-2 border-white ring-2 ring-blue-400/70 shadow-xl hover:scale-[1.015] active:scale-[0.99] transition-all text-left flex flex-col gap-2"
              >
                <div className="flex items-center justify-between px-2 pt-0.5">
                  <span className="text-lg sm:text-xl font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]">
                    Canal Kart 3D &amp; TPL
                  </span>
                  <Layers className="w-5 h-5 text-white drop-shadow" />
                </div>
                <div className="rounded-xl bg-gradient-to-b from-slate-900 to-blue-950 border border-sky-300/60 p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-400/70 flex items-center justify-center shrink-0">
                      <Trophy className="w-6 h-6 text-amber-300" />
                    </div>
                    <div>
                      <span className="block text-sm font-black text-white">
                        27 Modelos RiiStudio + Editor TPL
                      </span>
                      <span className="block text-[11px] text-slate-300">
                        Inspeccionar cabezas 3D, texturas y Hubert Shader
                      </span>
                    </div>
                  </div>
                  <span className="text-xl font-black text-amber-300 group-hover:translate-x-1 transition-transform">
                    ▶
                  </span>
                </div>
              </button>
            </div>

            {/* Instant Race Launch Bar + Quick Actions */}
            <div className="relative z-10 max-w-4xl w-full mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                onClick={() => {
                  sound.playVictory();
                  onStartGame();
                }}
                className="flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-105 border-2 border-white ring-2 ring-emerald-500/60 text-slate-950 font-black text-base uppercase tracking-wider shadow-xl flex items-center justify-center gap-2.5 transition active:scale-[0.99]"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>¡{activeModeSpec.name}: {selectedLevel.name} ({selectedCC})!</span>
              </button>

              <button
                onClick={() => {
                  sound.playClick();
                  onOpenPluginModal();
                }}
                className="px-4 py-3.5 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 hover:brightness-105 border-2 border-white ring-2 ring-amber-400/60 text-slate-950 font-black text-xs uppercase tracking-wide shadow-lg flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4" />
                <span>Crear Piloto</span>
              </button>
            </div>
          </div>
        )}

        {/* VIEW 2: DARK SCANLINES CHARACTER & COURSE CONFIGURATOR */}
        {menuView === 'GP_SETUP' && (
          <div className="relative flex-1 rounded-2xl overflow-hidden border-2 border-slate-500 bg-[repeating-linear-gradient(0deg,#09090b_0px,#09090b_3px,#161822_3px,#161822_6px)] p-4 sm:p-5 shadow-2xl flex flex-col gap-4 text-slate-100">
            {/* Subtle Gold Trophy Watermark */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.06]">
              <Trophy className="w-72 h-72 text-amber-400" />
            </div>

            {/* Sub-View Tabs inside Dark Scanlines */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 pb-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    sound.playClick();
                    setSetupTab('DRIVERS');
                  }}
                  className={`px-4 py-2 rounded-xl border-2 text-xs font-black uppercase tracking-wider transition-all ${
                    setupTab === 'DRIVERS'
                      ? 'bg-amber-400/20 border-amber-400 text-amber-300 shadow-[0_0_12px_rgba(250,204,21,0.35)]'
                      : 'bg-slate-900/80 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  1. Pilotos (TPL 64×64)
                </button>
                <button
                  onClick={() => {
                    sound.playClick();
                    setSetupTab('COURSES');
                  }}
                  className={`px-4 py-2 rounded-xl border-2 text-xs font-black uppercase tracking-wider transition-all ${
                    setupTab === 'COURSES'
                      ? 'bg-amber-400/20 border-amber-400 text-amber-300 shadow-[0_0_12px_rgba(250,204,21,0.35)]'
                      : 'bg-slate-900/80 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  2. Circuitos, Cilindrada y Karts
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    sound.playClick();
                    onOpenModelViewer();
                  }}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-600 text-sky-300 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>27 JSON</span>
                </button>
                <button
                  onClick={() => {
                    sound.playClick();
                    onOpenPluginModal();
                  }}
                  className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-300 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Nuevo Piloto</span>
                </button>
              </div>
            </div>

            {/* 2-Column Content: Left 3D Turntable Spotlight + Right Golden Grid */}
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1">
              {/* LEFT: 3D Spotlight + Nameplate Bar + Stats */}
              <div className="lg:col-span-5 flex flex-col gap-3 bg-slate-950/75 border border-slate-700/80 rounded-2xl p-3.5">
                <div className="relative h-52 sm:h-60 rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
                  <div ref={previewContainerRef} className="w-full h-full" />
                  {isLoading3D && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 text-xs font-semibold text-amber-300">
                      Cargando modelo 3D...
                    </div>
                  )}
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/90 border border-amber-400/50 text-[10px] font-mono text-amber-300">
                    {baseModelInfo.id}.json · {selectedCC}
                  </div>
                </div>

                {/* Classic Dark Metallic Nameplate Bar */}
                <div className="py-2 px-4 rounded-xl bg-gradient-to-r from-slate-900 via-amber-500/20 to-slate-900 border border-amber-400/60 text-center shadow-inner">
                  <h2 className="text-xl font-black text-white tracking-tight truncate">
                    {selectedDriver.name}
                  </h2>
                  <p className="text-[11px] text-amber-300/90 truncate">
                    {selectedDriver.title} · {selectedTruck.name}
                  </p>
                </div>

                {/* Driver Stat Bars */}
                <div className="space-y-2 text-xs px-1">
                  <div>
                    <div className="flex justify-between text-slate-300 mb-0.5">
                      <span>Velocidad</span>
                      <span className="font-mono tabular-nums text-sky-300 font-bold">
                        {selectedDriver.stats.speed}
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-400 rounded-full"
                        style={{ width: `${Math.min(100, selectedDriver.stats.speed)}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-300 mb-0.5">
                      <span>Agarre / Drift</span>
                      <span className="font-mono tabular-nums text-emerald-300 font-bold">
                        {selectedDriver.stats.grip}
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 rounded-full"
                        style={{ width: `${Math.min(100, selectedDriver.stats.grip)}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-300 mb-0.5">
                      <span>Aceleración</span>
                      <span className="font-mono tabular-nums text-amber-300 font-bold">
                        {selectedDriver.stats.retention}
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full"
                        style={{ width: `${Math.min(100, selectedDriver.stats.retention)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Launch Race Button */}
                <button
                  onClick={() => {
                    sound.playVictory();
                    onStartGame();
                  }}
                  className="mt-auto w-full py-3.5 px-5 bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-110 border-2 border-emerald-200 text-slate-950 font-black text-sm uppercase tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-2 transition active:scale-[0.99]"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>¡Iniciar {activeModeSpec.name} ({selectedCC})!</span>
                </button>
              </div>

              {/* RIGHT: Golden-Framed Roster Grid OR Course/CC/Kart Config */}
              <div className="lg:col-span-7 flex flex-col gap-3">
                {setupTab === 'DRIVERS' ? (
                  <div className="flex flex-col gap-3 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                        Cuadrícula de Pilotos (MenuSingle.szs TPL 64×64)
                      </span>
                      <button
                        onClick={() => {
                          sound.playClick();
                          setSetupTab('COURSES');
                        }}
                        className="text-xs font-bold text-sky-300 hover:text-sky-200 underline"
                      >
                        Siguiente: Circuitos →
                      </button>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[370px] overflow-y-auto pr-1">
                      {plugins.map((driver) => {
                        const isSelected = driver.id === selectedDriver.id;
                        const charId = driver.characterId || 'mb_mii_m';
                        return (
                          <button
                            key={driver.id}
                            onClick={() => {
                              sound.playClick();
                              onSelectDriver(driver);
                            }}
                            className={`p-2 rounded-lg border-2 text-center flex flex-col items-center gap-1 transition-all ${
                              isSelected
                                ? 'bg-amber-400/20 border-yellow-400 shadow-[0_0_14px_rgba(250,204,21,0.5)]'
                                : 'bg-slate-900/85 border-amber-700/50 hover:border-amber-400/80'
                            }`}
                          >
                            <TPLPortrait
                              characterId={charId}
                              size={64}
                              alt={driver.name}
                              className="w-14 h-14 rounded bg-slate-950 border border-slate-700"
                            />
                            <span className="text-[11px] font-black text-white truncate w-full leading-tight">
                              {driver.name}
                            </span>
                          </button>
                        );
                      })}

                      <button
                        onClick={() => {
                          sound.playVictory();
                          onCreateRandomDriver();
                        }}
                        className="p-2 rounded-lg border-2 border-dashed border-emerald-400/70 bg-emerald-500/15 hover:bg-emerald-500/25 flex flex-col items-center justify-center gap-1 min-h-[96px]"
                      >
                        <Shuffle className="w-6 h-6 text-emerald-300" />
                        <span className="text-[11px] font-black text-emerald-200">Aleatorio</span>
                      </button>

                      <button
                        onClick={() => {
                          sound.playClick();
                          onOpenPluginModal();
                        }}
                        className="p-2 rounded-lg border-2 border-dashed border-amber-400/70 bg-amber-500/15 hover:bg-amber-500/25 flex flex-col items-center justify-center gap-1 min-h-[96px]"
                      >
                        <UserPlus className="w-6 h-6 text-amber-300" />
                        <span className="text-[11px] font-black text-amber-200">Crear Mii/GP</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4 flex-1">
                    {/* Engine CC Selector */}
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                          <Zap className="w-4 h-4" />
                          <span>Cilindrada</span>
                        </h3>
                        <span className="text-[11px] text-slate-300">
                          {ENGINE_CLASSES[selectedCC].subtitle}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {ENGINE_CLASS_ORDER.map((cc) => {
                          const active = selectedCC === cc;
                          return (
                            <button
                              key={cc}
                              onClick={() => {
                                sound.playClick();
                                onSelectCC(cc);
                              }}
                              className={`py-2 px-2 rounded-lg border-2 text-xs font-black tracking-wide transition-all ${
                                active
                                  ? 'bg-amber-400/20 border-yellow-400 text-amber-200 shadow-[0_0_12px_rgba(250,204,21,0.4)]'
                                  : 'bg-slate-900/85 border-amber-700/50 text-slate-300 hover:border-amber-400'
                              }`}
                            >
                              {cc}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Circuit List with Live Track Maps & Trophy Badges */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                          <MapPin className="w-4 h-4" />
                          <span>Circuitos y Mapa de Pista</span>
                        </h3>
                        <span className="text-[10px] font-mono text-amber-300">
                          {selectedCC === 'Mirror' ? '⇄ Pista Invertida (Espejo)' : `${levels.length} pistas disponibles`}
                        </span>
                      </div>

                      {/* Active Circuit Map Spotlight */}
                      <div className="rounded-xl bg-slate-950/90 border-2 border-sky-400/60 p-3 flex items-center gap-3 shadow-inner">
                        <TrackMinimap
                          level={selectedLevel}
                          engineCC={selectedCC}
                          size="lg"
                          className="bg-slate-900 border border-slate-700 p-1.5 shrink-0"
                        />
                        {selectedLevel.minimapUrl && (
                          <div className="hidden sm:flex w-20 h-28 rounded-xl bg-white p-1 border border-slate-300 shrink-0 items-center justify-center">
                            <img
                              src={selectedLevel.minimapUrl}
                              alt={selectedLevel.name}
                              className="w-full h-full object-contain"
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-[10px] font-black text-sky-300 uppercase">
                              {selectedLevel.hazardLevel}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] font-mono font-bold text-amber-300">
                              {selectedLevel.distanceMeters}m · {selectedLevel.timeLimitSec}s
                            </span>
                            {selectedGameMode === 'time_trial' && savedTimeTrialBest !== null && (
                              <span className="px-2 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/60 text-[10px] font-mono font-bold text-emerald-300">
                                ⏱ Récord: {savedTimeTrialBest}s
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm sm:text-base font-black text-white truncate">
                            {selectedLevel.name}
                          </h4>
                          <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                            {selectedLevel.description}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-1.5">
                        {levels.map((lvl) => {
                          const active = lvl.id === selectedLevel.id;
                          const emblem = CUP_EMBLEMS[lvl.id];
                          const earnedTrophy = activeLicense.trophies?.[selectedCC]?.[lvl.id] || 'none';
                          const trophyIcon =
                            earnedTrophy === 'gold'
                              ? '🏆'
                              : earnedTrophy === 'silver'
                              ? '🥈'
                              : earnedTrophy === 'bronze'
                              ? '🥉'
                              : '';
                          return (
                            <button
                              key={lvl.id}
                              onClick={() => {
                                sound.playClick();
                                onSelectLevel(lvl);
                              }}
                              className={`px-3 py-2 rounded-lg border-2 text-left transition-all flex items-center justify-between gap-2 ${
                                active
                                  ? 'bg-amber-400/20 border-yellow-400 text-white shadow-[0_0_12px_rgba(250,204,21,0.35)]'
                                  : 'bg-slate-900/85 border-amber-700/45 text-slate-300 hover:border-amber-400/80'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <TrackMinimap
                                  level={lvl}
                                  engineCC={selectedCC}
                                  size="sm"
                                  className="bg-slate-950 border border-slate-700 p-0.5 shrink-0"
                                />
                                <div className="min-w-0">
                                  <span className="block text-xs font-black truncate">
                                    {emblem?.emoji || '🏁'} {lvl.name}
                                  </span>
                                  <span className="block text-[10px] text-slate-400 truncate">
                                    {lvl.description}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {trophyIcon && (
                                  <span className="text-sm" title={`Trofeo ${selectedCC}`}>
                                    {trophyIcon}
                                  </span>
                                )}
                                <span className="text-[11px] font-mono tabular-nums text-amber-300 font-bold">
                                  {lvl.distanceMeters}m
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Kart Selection */}
                    <div className="flex flex-col gap-1.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                        <Car className="w-4 h-4" />
                        <span>Vehículos</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {trucks.map((trk) => {
                          const isLocked = trk.minVersion === '5.0.0' && !isPatchInstalled;
                          const active = trk.id === selectedTruck.id;
                          return (
                            <button
                              key={trk.id}
                              disabled={isLocked}
                              onClick={() => {
                                sound.playClick();
                                onSelectTruck(trk);
                              }}
                              className={`px-2.5 py-2 rounded-lg border-2 text-left transition-all flex items-center justify-between gap-2 ${
                                isLocked
                                  ? 'opacity-45 cursor-not-allowed bg-slate-950 border-slate-800 text-slate-500'
                                  : active
                                  ? 'bg-amber-400/20 border-yellow-400 text-white'
                                  : 'bg-slate-900/85 border-slate-700 text-slate-300 hover:border-amber-400/70'
                              }`}
                            >
                              <span className="text-[11px] font-bold truncate">{trk.name}</span>
                              <span className="text-[10px] font-mono tabular-nums text-amber-300 flex items-center gap-1 shrink-0">
                                <Gauge className="w-3 h-3" /> {trk.enginePower}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: FRIEND ROSTER GLOBE VIEW */}
        {menuView === 'FRIENDS' && (
          <FriendRosterView
            activePlayerName={activeLicense.playerName}
            activeCharacterId={activeCharId}
            onRaceAgainstFriend={(friend) => {
              onSelectCC(friend.favoriteCC);
              onStartGame();
            }}
          />
        )}
      </main>

      {/* Curved White Scanline Bottom Footer Bar with Back Pill & Checkered Corner */}
      <footer
        className={`relative bg-[repeating-linear-gradient(0deg,#ffffff_0px,#ffffff_2px,#eef2f7_2px,#eef2f7_4px)] border-t-4 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 ${
          isCourseAccent ? 'border-amber-500' : 'border-indigo-400'
        }`}
      >
        <div className="flex items-center gap-2">
          {menuView !== 'HUB' ? (
            <button
              onClick={() => {
                sound.playClick();
                setMenuView('HUB');
              }}
              className="px-4 py-1.5 rounded-full bg-gradient-to-b from-white via-slate-100 to-slate-300 border-2 border-slate-400 shadow font-black text-xs text-slate-800 flex items-center gap-1.5 hover:brightness-105 active:scale-95 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-rose-500" />
              <span>Atrás</span>
            </button>
          ) : (
            <button
              onClick={() => {
                sound.playClick();
                onOpenActualizmModal();
              }}
              className="px-3.5 py-1.5 rounded-full bg-gradient-to-b from-white via-slate-100 to-slate-300 border-2 border-slate-400 shadow font-black text-xs text-slate-800 flex items-center gap-1.5 hover:brightness-105 transition"
            >
              <FileImage className="w-3.5 h-3.5 text-purple-600" />
              <span>Parche .actualizm ({isPatchInstalled ? 'v5.0.0' : 'v1.0.0'})</span>
            </button>
          )}

          <button
            onClick={() => {
              sound.playClick();
              onOpenModelViewer();
            }}
            className="hidden sm:inline-flex px-3 py-1.5 rounded-full bg-slate-200/80 hover:bg-slate-300 border border-slate-400 text-[11px] font-bold text-slate-700 items-center gap-1"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Modelos 3D</span>
          </button>

          <button
            onClick={() => {
              sound.playVictory();
              void downloadGodotProjectZip();
            }}
            className="inline-flex px-3 py-1.5 rounded-full bg-gradient-to-b from-sky-500 to-blue-700 hover:brightness-110 border border-white text-[11px] font-black text-white items-center gap-1.5 shadow"
            title="Descargar proyecto completo para Godot Engine 4.3 (Windows PC y Android Cel)"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Godot 4 (PC/Cel .ZIP)</span>
          </button>

          <button
            onClick={() => {
              sound.playVictory();
              void downloadGitHubIndexHtml();
            }}
            className="inline-flex px-3 py-1.5 rounded-full bg-gradient-to-b from-emerald-500 to-teal-700 hover:brightness-110 border border-white text-[11px] font-black text-white items-center gap-1.5 shadow"
            title="Descargar index.html autocontenido listo para subir y jugar en GitHub Pages"
          >
            <Globe2 className="w-3.5 h-3.5" />
            <span>GitHub index.html</span>
          </button>
        </div>

        <span className="text-[11px] font-semibold text-slate-600 hidden md:inline">
          PC: <strong className="text-slate-900">W/A/S/D</strong> Conducir ·{' '}
          <strong className="text-slate-900">Shift</strong> Drift ·{' '}
          <strong className="text-slate-900">Espacio</strong> Objeto · Móvil/Mando: Volante Táctil, Giroscopio y Gamepad
        </span>

        {/* Bottom-Right Checkered Racing Accent */}
        <div
          className={`w-16 h-4 opacity-60 rounded-sm ${
            isCourseAccent
              ? 'bg-[repeating-conic-gradient(#f59e0b_0_90deg,#ffffff_90deg_180deg)]'
              : 'bg-[repeating-conic-gradient(#6366f1_0_90deg,#ffffff_90deg_180deg)]'
          } [background-size:10px_10px]`}
        />
      </footer>
    </div>
  );
};
