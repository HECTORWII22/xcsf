/**
 * Mario Kart Wii 3D GP - Main Application Entry Point
 * Handles applet states, 3D Canvas initialization, modals, and racing input routing.
 */

import React, { useState, useEffect, useRef } from 'react';
import { CargoGame3D } from './game/CargoGame3D';
import { DriverLicense, DriverPlugin, EngineCC, GameMode, GameState, LevelConfig, RaceProgress, RaceStandingEntry, TrophyRank, TruckConfig, VersionNumber } from './game/types';
import { LEVELS, TRUCKS } from './game/levels';
import { getTargetLapLength } from './game/trackPath';
import { DEFAULT_PLUGINS, createRandomDriverPlugin, getStoredPlugins } from './game/plugins';
import {
  getActiveLicenseId,
  getStoredLicenses,
  recordRaceResultToLicense,
  resetLicenseSlot,
  saveTimeTrialRecord,
  setActiveLicenseId,
  updateLicense,
} from './game/licenses';
import { isActualizmPatchInstalled } from './game/actualizmPatch';
import { WEATHER_PRESETS } from './game/weather';
import { sound } from './game/audio';

import { TitleScreen } from './components/TitleScreen';
import { GameHUD } from './components/GameHUD';
import { TouchControls } from './components/TouchControls';
import { USBLinkModal } from './components/USBLinkModal';
import { PluginManagerModal } from './components/PluginManagerModal';
import { ActualizmModal } from './components/ActualizmModal';
import { GameOverModal, PauseModal, VictoryModal } from './components/EndGameModal';
import { ModelViewerModal } from './components/ModelViewerModal';
import { LicenseModal } from './components/LicenseModal';
import { RiiStudioModelInfo } from './game/RiiStudioLoader';

export default function App() {
  // Navigation & Modals State
  const [gameState, setGameState] = useState<GameState>('TITLE');

  // Modals visibility
  const [showUSBModal, setShowUSBModal] = useState<boolean>(false);
  const [showPluginModal, setShowPluginModal] = useState<boolean>(false);
  const [showActualizmModal, setShowActualizmModal] = useState<boolean>(false);
  const [showModelViewerModal, setShowModelViewerModal] = useState<boolean>(false);
  const [showLicenseModal, setShowLicenseModal] = useState<boolean>(false);

  // Configuration State
  const [levels] = useState<LevelConfig[]>(LEVELS);
  const [trucks] = useState<TruckConfig[]>(TRUCKS);
  const [plugins, setPlugins] = useState<DriverPlugin[]>(getStoredPlugins());
  const [licenses, setLicenses] = useState<DriverLicense[]>(getStoredLicenses());
  const [activeLicenseId, setActiveLicenseIdState] = useState<string>(getActiveLicenseId());
  const [selectedCC, setSelectedCC] = useState<EngineCC>('150cc');
  const [selectedGameMode, setSelectedGameMode] = useState<GameMode>('grand_prix');
  const [rtxEnabled, setRtxEnabled] = useState<boolean>(true);
  const [targetFps, setTargetFps] = useState<number>(120);
  const [currentFps, setCurrentFps] = useState<number>(120);

  const [selectedLevel, setSelectedLevel] = useState<LevelConfig>(LEVELS[0]);
  const [selectedTruck, setSelectedTruck] = useState<TruckConfig>(TRUCKS[0]);
  const [selectedDriver, setSelectedDriver] = useState<DriverPlugin>(plugins[0] || DEFAULT_PLUGINS[0]);
  const [isPatchInstalled, setIsPatchInstalled] = useState<boolean>(isActualizmPatchInstalled());
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());

  const activeLicense = licenses.find((l) => l.id === activeLicenseId) || licenses[0];

  // Live Gameplay Telemetry
  const [speedKmh, setSpeedKmh] = useState<number>(0);
  const [currentDist, setCurrentDist] = useState<number>(0);
  const [totalDist, setTotalDist] = useState<number>(getTargetLapLength(LEVELS[0]) * 3);
  const [currentWeather, setCurrentWeather] = useState(WEATHER_PRESETS.sunny);
  const [raceProgress, setRaceProgress] = useState<RaceProgress | undefined>(undefined);

  const [endStats, setEndStats] = useState<{ timeSec: number; position: number; score: number; standings?: RaceStandingEntry[] } | null>(null);
  const [timeTrialResult, setTimeTrialResult] = useState<{ bestTimeSec: number; isNewRecord: boolean } | null>(null);
  const [licenseReward, setLicenseReward] = useState<{
    licenseName: string;
    vrPoints: number;
    vrDelta: number;
    earnedTrophy: TrophyRank;
    engineCC: EngineCC;
  } | null>(null);
  const [gameOverReason, setGameOverReason] = useState<string>('');
  const [isMultiplayer, setIsMultiplayer] = useState<boolean>(false);

  // 3D Canvas Mount Ref & Instance
  const mountRef = useRef<HTMLDivElement>(null);
  const gameEngineRef = useRef<CargoGame3D | null>(null);

  // Cleanup & Initialize 3D Engine on Start
  useEffect(() => {
    if (gameState === 'DRIVING' && mountRef.current) {
      // Destroy any existing instance
      if (gameEngineRef.current) {
        gameEngineRef.current.destroy();
        gameEngineRef.current = null;
      }

      setSpeedKmh(0);
      setCurrentDist(0);
      setTotalDist(getTargetLapLength(selectedLevel) * 3);

      // Create new Three.js Racing Engine
      const engine = new CargoGame3D(
        mountRef.current,
        selectedLevel,
        selectedTruck,
        selectedDriver,
        {
          onDistanceChange: (cDist, tDist) => {
            setCurrentDist(cDist);
            setTotalDist(tDist);
          },
          onSpeedChange: (speed) => setSpeedKmh(speed),
          onWeatherChange: (w) => setCurrentWeather(w),
          onRaceProgressChange: (prog) => setRaceProgress(prog),
          onFpsChange: (fps) => setCurrentFps(fps),
          onLevelComplete: (stats) => {
            if (selectedGameMode === 'time_trial') {
              const record = saveTimeTrialRecord(selectedLevel.id, selectedCC, stats.timeSec);
              setTimeTrialResult(record);
              setLicenseReward(null);
            } else if (selectedGameMode === 'balloon_battle') {
              setTimeTrialResult(null);
              setLicenseReward(null);
            } else {
              const reward = recordRaceResultToLicense(
                activeLicenseId,
                selectedCC,
                selectedLevel.id,
                stats.position,
                stats.score,
                selectedDriver.characterId
              );
              setLicenses(reward.updatedList);
              const updatedLic = reward.updatedList.find((l) => l.id === activeLicenseId) || reward.updatedList[0];
              setTimeTrialResult(null);
              setLicenseReward({
                licenseName: updatedLic.playerName,
                vrPoints: updatedLic.vrPoints,
                vrDelta: reward.vrDelta,
                earnedTrophy: reward.earnedTrophy,
                engineCC: selectedCC,
              });
            }
            setEndStats(stats);
            setGameState('LEVEL_COMPLETE');
          },
          onGameOver: (reason) => {
            setGameOverReason(reason);
            setGameState('GAME_OVER');
          },
        },
        isMultiplayer,
        undefined,
        selectedCC,
        selectedGameMode,
        rtxEnabled,
        targetFps
      );

      gameEngineRef.current = engine;

      return () => {
        engine.destroy();
        gameEngineRef.current = null;
      };
    }
  }, [gameState, selectedLevel, selectedTruck, selectedDriver, isMultiplayer, selectedCC, activeLicenseId, selectedGameMode]);

  const handleStartGame = () => {
    setIsMultiplayer(false);
    setGameState('DRIVING');
  };

  const handleCreateRandomDriver = () => {
    const { driver, updatedList } = createRandomDriverPlugin();
    setPlugins(updatedList);
    setSelectedDriver(driver);
  };

  const handleSelectCharacterFromViewer = (model: RiiStudioModelInfo) => {
    const existingPlugin = plugins.find(
      (p) => p.characterId === model.id || p.name.toLowerCase() === model.character.toLowerCase()
    );
    if (existingPlugin) {
      setSelectedDriver(existingPlugin);
    } else {
      const newDriver: DriverPlugin = {
        id: 'mkwii_' + model.id,
        characterId: model.id,
        name: model.character,
        title: model.vehicleName,
        avatarUrl: model.textureFile,
        primaryColor: model.primaryColor,
        bio: `Piloto RiiStudio #${model.number} (${model.id}.json).`,
        minVersion: '1.0.0',
        mkwiiSource: true,
        mkwiiVehicle: model.vehicleName,
        stats: {
          speed: model.stats.speed,
          grip: model.stats.handling,
          retention: 90,
          craneSpeed: 85,
          torque: model.stats.weight,
        },
        customScript: `// Perk ${model.character}\nfunction applyPerk(v) { v.speed += 5; }`,
        isCustom: false,
      };
      setSelectedDriver(newDriver);
    }

    const matchingKart = trucks.find((t) => t.type === 'go_kart') || trucks[0];
    setSelectedTruck(matchingKart);
  };

  const handleStartMultiplayerMatch = (_mode: 'usb_cable' | 'split_screen' | 'bluetooth', hostVersion: VersionNumber) => {
    setShowUSBModal(false);
    setIsMultiplayer(true);
    setGameState('DRIVING');

    if (hostVersion === '5.0.0' || isPatchInstalled) {
      setSelectedTruck(trucks.find((t) => t.id === 'cyber_hauler') || trucks[0]);
    }
  };

  const handleToggleMute = () => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
  };

  const handleWeatherChange = (w: typeof currentWeather) => {
    setCurrentWeather(w);
    if (gameEngineRef.current) {
      gameEngineRef.current.setWeather(w);
    }
  };

  const handleToggleRTX = () => {
    setRtxEnabled((prev) => {
      const next = !prev;
      gameEngineRef.current?.setRTXEnabled(next);
      return next;
    });
  };

  const handleChangeTargetFps = (fps: number) => {
    const clamped = Math.min(120, Math.max(1, Math.round(fps)));
    setTargetFps(clamped);
    gameEngineRef.current?.setTargetFps(clamped);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans text-slate-100 select-none">
      {/* 3D WebGL Canvas Container */}
      {(gameState === 'DRIVING' || gameState === 'PAUSED') && (
        <div ref={mountRef} className="absolute inset-0 z-0 w-full h-full" />
      )}

      {/* Main Title Screen */}
      {gameState === 'TITLE' && (
        <TitleScreen
          levels={levels}
          trucks={trucks}
          plugins={plugins}
          selectedLevel={selectedLevel}
          selectedTruck={selectedTruck}
          selectedDriver={selectedDriver}
          activeLicense={activeLicense}
          selectedCC={selectedCC}
          selectedGameMode={selectedGameMode}
          rtxEnabled={rtxEnabled}
          targetFps={targetFps}
          onSelectLevel={setSelectedLevel}
          onSelectTruck={setSelectedTruck}
          onSelectDriver={setSelectedDriver}
          onSelectCC={setSelectedCC}
          onSelectGameMode={setSelectedGameMode}
          onToggleRTX={handleToggleRTX}
          onChangeTargetFps={handleChangeTargetFps}
          onStartGame={handleStartGame}
          onOpenUSBModal={() => setShowUSBModal(true)}
          onOpenPluginModal={() => setShowPluginModal(true)}
          onOpenActualizmModal={() => setShowActualizmModal(true)}
          onOpenModelViewer={() => setShowModelViewerModal(true)}
          onOpenLicenseModal={() => setShowLicenseModal(true)}
          onCreateRandomDriver={handleCreateRandomDriver}
          isPatchInstalled={isPatchInstalled}
        />
      )}

      {/* Active Game HUD & Touch Controls Overlay */}
      {gameState === 'DRIVING' && (
        <>
          <GameHUD
            level={selectedLevel}
            truck={selectedTruck}
            driver={selectedDriver}
            weather={currentWeather}
            raceProgress={raceProgress}
            engineCC={selectedCC}
            rtxEnabled={rtxEnabled}
            targetFps={targetFps}
            currentFps={currentFps}
            speedKmh={speedKmh}
            currentDistMeters={currentDist}
            totalDistMeters={totalDist}
            onPauseToggle={() => setGameState('PAUSED')}
            onWeatherChange={handleWeatherChange}
            onToggleRTX={handleToggleRTX}
            onChangeTargetFps={handleChangeTargetFps}
          />

          <TouchControls
            onDrivingInputs={(inputs) => gameEngineRef.current?.setDrivingInputs(inputs)}
            onToggleMute={handleToggleMute}
            isMuted={isMuted}
            heldItem={raceProgress?.heldItem}
          />
        </>
      )}

      {/* USB-C Cable Offline Multiplayer Modal */}
      {showUSBModal && (
        <USBLinkModal
          onClose={() => setShowUSBModal(false)}
          onStartMultiplayerMatch={handleStartMultiplayerMatch}
        />
      )}

      {/* Character Plugin Store & Creator Modal */}
      {showPluginModal && (
        <PluginManagerModal
          plugins={plugins}
          selectedPluginId={selectedDriver.id}
          onSelectPlugin={setSelectedDriver}
          onUpdatePlugins={setPlugins}
          onClose={() => setShowPluginModal(false)}
        />
      )}

      {/* 3D Model & Roster Channel Showcase Modal (RiiStudio & Hubert Shader) */}
      {showModelViewerModal && (
        <ModelViewerModal
          onClose={() => setShowModelViewerModal(false)}
          onSelectCharacter={handleSelectCharacterFromViewer}
          activeModelId={selectedDriver.characterId || 'mb_mii_m'}
        />
      )}

      {/* .actualizm.png Version Update Console Modal */}
      {showActualizmModal && (
        <ActualizmModal
          onClose={() => setShowActualizmModal(false)}
          onPatchStateChange={setIsPatchInstalled}
        />
      )}

      {/* Driver License Card Modal */}
      {showLicenseModal && (
        <LicenseModal
          licenses={licenses}
          activeLicenseId={activeLicense.id}
          selectedCC={selectedCC}
          selectedDriver={selectedDriver}
          levels={levels}
          onSelectLicense={(id) => {
            setActiveLicenseId(id);
            setActiveLicenseIdState(id);
          }}
          onUpdateLicense={(updated) => setLicenses(updateLicense(updated))}
          onResetLicense={(id) => setLicenses(resetLicenseSlot(id))}
          onSelectCC={setSelectedCC}
          onSelectLevel={setSelectedLevel}
          onClose={() => setShowLicenseModal(false)}
        />
      )}

      {/* Pause Modal */}
      {gameState === 'PAUSED' && (
        <PauseModal
          onResume={() => setGameState('DRIVING')}
          onRestart={handleStartGame}
          onMainMenu={() => setGameState('TITLE')}
        />
      )}

      {/* Victory Modal */}
      {gameState === 'LEVEL_COMPLETE' && endStats && (
        <VictoryModal
          stats={endStats}
          gameMode={selectedGameMode}
          timeTrialResult={timeTrialResult}
          licenseReward={licenseReward}
          onRestart={handleStartGame}
          onMainMenu={() => setGameState('TITLE')}
        />
      )}

      {/* Game Over Modal */}
      {gameState === 'GAME_OVER' && (
        <GameOverModal
          reason={gameOverReason}
          onRestart={handleStartGame}
          onMainMenu={() => setGameState('TITLE')}
        />
      )}
    </div>
  );
}
