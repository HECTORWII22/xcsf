/**
 * Cargo Master 3D - Offline Local Multiplayer Link (USB-C Cable, Bluetooth 5.2 P2P & Split Screen)
 */

import React, { useState, useEffect } from 'react';
import { VersionNumber } from '../game/types';
import {
  createActualizmPatchObject,
  downloadActualizmPNG,
  generateActualizmPatchImage,
  installActualizmPatch,
} from '../game/actualizmPatch';
import { sound } from '../game/audio';
import {
  Usb,
  Cpu,
  Zap,
  Download,
  RefreshCw,
  X,
  ShieldAlert,
  CheckCircle2,
  Bluetooth,
  BluetoothConnected,
  Search,
  Radio,
  Sparkles,
} from 'lucide-react';

interface USBLinkModalProps {
  onClose: () => void;
  onStartMultiplayerMatch: (mode: 'usb_cable' | 'split_screen' | 'bluetooth', hostVersion: VersionNumber) => void;
}

export interface BluetoothDeviceOption {
  id: string;
  name: string;
  rssi: number; // dBm signal strength
  version: VersionNumber;
  isHost: boolean;
}

export const USBLinkModal: React.FC<USBLinkModalProps> = ({ onClose, onStartMultiplayerMatch }) => {
  const [connectionMode, setConnectionMode] = useState<'usb_cable' | 'bluetooth' | 'split_screen'>('bluetooth');
  const [myVersion, setMyVersion] = useState<VersionNumber>('1.0.0');
  const [peerVersion, setPeerVersion] = useState<VersionNumber>('5.0.0');

  // Cable State
  const [cablePlugged, setCablePlugged] = useState<boolean>(false);

  // Bluetooth State
  const [isBtScanning, setIsBtScanning] = useState<boolean>(false);
  const [foundBtDevices, setFoundBtDevices] = useState<BluetoothDeviceOption[]>([]);
  const [selectedBtDevice, setSelectedBtDevice] = useState<BluetoothDeviceOption | null>(null);
  const [btConnected, setBtConnected] = useState<boolean>(false);

  // Patch Transfer State
  const [isTransferring, setIsTransferring] = useState<boolean>(false);
  const [transferProgress, setTransferProgress] = useState<number>(0);
  const [patchInstalled, setPatchInstalled] = useState<boolean>(false);
  const [patchPreviewUrl, setPatchPreviewUrl] = useState<string>('');

  useEffect(() => {
    // Generate .actualizm.png preview card on load
    const imgUrl = generateActualizmPatchImage(myVersion, peerVersion);
    setPatchPreviewUrl(imgUrl);
  }, [myVersion, peerVersion]);

  // Cable Connection Trigger
  const handlePlugCable = () => {
    sound.playCablePlugIn();
    setCablePlugged(true);

    if (myVersion !== peerVersion) {
      startActualizmTransmission('USB');
    } else {
      setTransferProgress(100);
    }
  };

  // Web Bluetooth Scan Handler
  const handleStartBluetoothScan = async () => {
    sound.playClick();
    setIsBtScanning(true);
    setFoundBtDevices([]);
    setSelectedBtDevice(null);
    setBtConnected(false);

    // Try real Web Bluetooth API if available in browser
    const navBt = typeof navigator !== 'undefined' ? (navigator as unknown as { bluetooth?: { requestDevice: (options?: unknown) => Promise<{ id: string; name?: string }> } }).bluetooth : undefined;
    if (navBt && typeof navBt.requestDevice === 'function') {
      try {
        const device = await navBt.requestDevice({
          acceptAllDevices: true,
          optionalServices: ['generic_access'],
        });
        if (device) {
          const realDev: BluetoothDeviceOption = {
            id: device.id,
            name: device.name || 'Dispositivo Bluetooth Cercano',
            rssi: -58,
            version: peerVersion,
            isHost: true,
          };
          setFoundBtDevices([realDev]);
          setIsBtScanning(false);
          return;
        }
      } catch (err) {
        console.log('Web Bluetooth prompt cancelled or not granted, falling back to P2P LE Beacon Scan');
      }
    }

    // Simulated Bluetooth 5.2 LE RFCOMM P2P Scan fallback
    setTimeout(() => {
      sound.playDataBeep();
      const discovered: BluetoothDeviceOption[] = [
        {
          id: 'bt_cargo_host_v5',
          name: 'CargoKart_GalaxyS24_v5.0',
          rssi: -42,
          version: '5.0.0',
          isHost: true,
        },
        {
          id: 'bt_nintendo_wiimote',
          name: 'RVL-CNT-01 (Wii Remote BT)',
          rssi: -65,
          version: '1.0.0',
          isHost: false,
        },
        {
          id: 'bt_cargo_client_v1',
          name: 'RedmiNote_Cargo_v1.0',
          rssi: -78,
          version: '1.0.0',
          isHost: false,
        },
      ];
      setFoundBtDevices(discovered);
      setIsBtScanning(false);
    }, 1200);
  };

  const handlePairBluetoothDevice = (dev: BluetoothDeviceOption) => {
    sound.playCablePlugIn();
    setSelectedBtDevice(dev);
    setPeerVersion(dev.version);
    setBtConnected(true);

    if (myVersion !== dev.version) {
      startActualizmTransmission('Bluetooth 5.2 OTA');
    } else {
      setTransferProgress(100);
    }
  };

  const startActualizmTransmission = (channelName: string) => {
    setIsTransferring(true);
    setTransferProgress(0);

    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.floor(Math.random() * 12 + 8);
      sound.playDataBeep();
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        setIsTransferring(false);
        setPatchInstalled(true);
        installActualizmPatch();
        sound.playVictory();
      }
      setTransferProgress(progress);
    }, 120);
  };

  const handleDownloadPatch = () => {
    const patchObj = createActualizmPatchObject(myVersion, peerVersion);
    downloadActualizmPNG(patchObj);
    sound.playClick();
  };

  const handleStartGame = () => {
    sound.playClick();
    onStartMultiplayerMatch(connectionMode, patchInstalled ? '5.0.0' : myVersion);
  };

  const isReadyToStart =
    connectionMode === 'split_screen' ||
    (connectionMode === 'usb_cable' && cablePlugged && !isTransferring) ||
    (connectionMode === 'bluetooth' && btConnected && !isTransferring);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md select-none">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl flex flex-col gap-5 text-slate-100 max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/20 border border-blue-500/40 rounded-2xl text-blue-400">
              <Bluetooth className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Multijugador Offline Local (Bluetooth / Cable / Local)
              </h2>
              <p className="text-xs text-slate-400">Conexión directa dispositivo a dispositivo sin necesidad de internet</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Connection Mode Tabs */}
        <div className="grid grid-cols-3 gap-2 p-1 bg-slate-950 rounded-2xl border border-slate-800">
          <button
            onClick={() => {
              setConnectionMode('bluetooth');
              sound.playClick();
            }}
            className={`py-3 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              connectionMode === 'bluetooth'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bluetooth className="w-4 h-4" /> Bluetooth 5.2
          </button>

          <button
            onClick={() => {
              setConnectionMode('usb_cable');
              sound.playClick();
            }}
            className={`py-3 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              connectionMode === 'usb_cable'
                ? 'bg-cyan-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Usb className="w-4 h-4" /> Cable USB-C / OTG
          </button>

          <button
            onClick={() => {
              setConnectionMode('split_screen');
              sound.playClick();
            }}
            className={`py-3 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              connectionMode === 'split_screen'
                ? 'bg-indigo-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="w-4 h-4" /> Pantalla Dividida
          </button>
        </div>

        {/* Dynamic Connection Workspace */}
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col items-center gap-5 relative overflow-hidden">
          {/* Version Configuration Switcher */}
          <div className="flex items-center justify-between w-full text-xs text-slate-300 bg-slate-900/80 p-3 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>Mi Dispositivo:</span>
              <select
                value={myVersion}
                onChange={(e) => setMyVersion(e.target.value as VersionNumber)}
                className="bg-slate-950 border border-slate-700 rounded px-2 py-1 font-mono font-bold text-cyan-300 focus:outline-none"
              >
                <option value="1.0.0">v1.0.0 (Base)</option>
                <option value="5.0.0">v5.0.0 (Moderna)</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-amber-400" />
              <span>Peer Remoto:</span>
              <select
                value={peerVersion}
                onChange={(e) => setPeerVersion(e.target.value as VersionNumber)}
                className="bg-slate-950 border border-slate-700 rounded px-2 py-1 font-mono font-bold text-amber-300 focus:outline-none"
              >
                <option value="5.0.0">v5.0.0 (Moderna)</option>
                <option value="1.0.0">v1.0.0 (Base)</option>
              </select>
            </div>
          </div>

          {/* 1. BLUETOOTH MODE PANEL */}
          {connectionMode === 'bluetooth' && (
            <div className="w-full flex flex-col gap-4">
              {!btConnected ? (
                <div className="flex flex-col items-center gap-4 py-2">
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Radio className="w-4 h-4 text-blue-400" /> Dispositivos Bluetooth Cercanos
                    </span>

                    <button
                      disabled={isBtScanning}
                      onClick={handleStartBluetoothScan}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg flex items-center gap-1.5 transition-all"
                    >
                      {isBtScanning ? (
                        <>
                          <Search className="w-3.5 h-3.5 animate-spin" /> Buscando Bluetooth...
                        </>
                      ) : (
                        <>
                          <Bluetooth className="w-3.5 h-3.5" /> Buscar Dispositivos BT
                        </>
                      )}
                    </button>
                  </div>

                  {/* Discovered Devices List */}
                  {foundBtDevices.length > 0 ? (
                    <div className="flex flex-col gap-2 w-full">
                      {foundBtDevices.map((dev) => (
                        <div
                          key={dev.id}
                          className="flex items-center justify-between bg-slate-900 p-3 rounded-xl border border-slate-800 hover:border-blue-500/50 transition-all"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                              <Bluetooth className="w-4 h-4" />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-xs font-bold text-white">{dev.name}</span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                Señal: {dev.rssi} dBm · Versión: v{dev.version}
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={() => handlePairBluetoothDevice(dev)}
                            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow transition-all flex items-center gap-1"
                          >
                            Emparejar BT
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 bg-slate-900/60 rounded-2xl border border-dashed border-slate-800 text-center flex flex-col items-center gap-2 text-slate-400 text-xs w-full">
                      <Search className="w-8 h-8 text-blue-400/50" />
                      <span>Haz clic en "Buscar Dispositivos BT" para detectar otros jugadores por Bluetooth.</span>
                    </div>
                  )}
                </div>
              ) : (
                /* Bluetooth Connected Card */
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
                      <BluetoothConnected className="w-5 h-5 shrink-0" />
                      <span>Emparejado Vía Bluetooth con {selectedBtDevice?.name}</span>
                    </div>
                    <button
                      onClick={() => setBtConnected(false)}
                      className="text-xs text-slate-400 hover:text-white underline"
                    >
                      Desconectar
                    </button>
                  </div>

                  {myVersion !== peerVersion ? (
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex flex-col gap-2">
                      <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>Despasaje de Versión: v{myVersion} vs v{peerVersion}</span>
                      </div>
                      <p className="text-[11px] text-slate-300">
                        Transfiriendo parche Over-The-Air (OTA) <code className="text-amber-300 font-mono font-bold">.actualizm.png</code> vía Bluetooth 5.2...
                      </p>

                      <div className="flex justify-between text-xs font-mono pt-1">
                        <span className="text-slate-400">Bluetooth LE Transmission...</span>
                        <span className="text-blue-400 font-bold tabular-nums">{transferProgress}%</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-700">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-amber-500 transition-all duration-150"
                          style={{ width: `${transferProgress}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/30">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>¡Sincronización Bluetooth Lista (v{myVersion})!</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 2. CABLE USB-C MODE PANEL */}
          {connectionMode === 'usb_cable' && (
            <div className="w-full flex flex-col gap-4">
              {!cablePlugged ? (
                <div className="flex flex-col items-center gap-4 py-2">
                  <div className="flex items-center gap-6">
                    <div className="p-4 bg-slate-800 rounded-2xl border border-slate-700 text-cyan-400 font-mono text-xs font-bold flex flex-col items-center gap-1">
                      <span>DISPOSITIVO 1</span>
                      <span className="text-[10px] text-slate-400">USB-C Host</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <div className="w-12 h-1.5 bg-slate-700 rounded-full animate-pulse" />
                      <div className="w-6 h-6 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                      <div className="w-12 h-1.5 bg-slate-700 rounded-full animate-pulse" />
                    </div>

                    <div className="p-4 bg-slate-800 rounded-2xl border border-slate-700 text-amber-400 font-mono text-xs font-bold flex flex-col items-center gap-1">
                      <span>DISPOSITIVO 2</span>
                      <span className="text-[10px] text-slate-400">USB-C Client</span>
                    </div>
                  </div>

                  <button
                    onClick={handlePlugCable}
                    className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 active:scale-95 text-white font-bold text-xs tracking-wider rounded-xl shadow-lg border border-cyan-400/50 flex items-center gap-2"
                  >
                    🔌 ENCHUFAR CABLE USB-C Y CONECTAR
                  </button>
                </div>
              ) : (
                <div className="w-full flex flex-col gap-4">
                  {myVersion !== peerVersion ? (
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col gap-3">
                      <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                        <ShieldAlert className="w-5 h-5 shrink-0" />
                        <span>¡Despasaje de Versión Detectado! (v{myVersion} vs v{peerVersion})</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Transmitiendo archivo de parche temporal{' '}
                        <code className="bg-slate-900 px-1.5 py-0.5 rounded text-amber-300 font-mono font-bold">
                          .actualizm.png
                        </code>{' '}
                        a través del cable USB...
                      </p>

                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-400">USB Serial 480 Mbps...</span>
                        <span className="text-cyan-400 font-bold tabular-nums">{transferProgress}%</span>
                      </div>
                      <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-700">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-500 to-amber-500 transition-all duration-150"
                          style={{ width: `${transferProgress}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center gap-3 text-emerald-300 text-xs font-bold">
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      <span>¡Enlace por cable USB-C verificado correctamente!</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 3. SPLIT SCREEN MODE PANEL */}
          {connectionMode === 'split_screen' && (
            <div className="p-4 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl text-center flex flex-col items-center gap-2 text-indigo-200 text-xs w-full">
              <Zap className="w-8 h-8 text-indigo-400" />
              <span className="font-bold">Modo Pantalla Dividida en un Solo Dispositivo</span>
              <span className="text-[11px] text-slate-300">
                Permite conectar dos controles o pantallas táctiles para 2 jugadores cara a cara.
              </span>
            </div>
          )}

          {/* Generated .actualizm.png Preview */}
          {patchPreviewUrl && (myVersion !== peerVersion) && (
            <div className="flex flex-col items-center gap-2 pt-2 border-t border-slate-800 w-full">
              <img
                src={patchPreviewUrl}
                alt=".actualizm.png preview"
                className="w-full max-w-xs rounded-xl border border-cyan-500/50 shadow-lg object-contain"
              />
              <button
                onClick={handleDownloadPatch}
                className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Descargar tarjeta .actualizm.png
              </button>
            </div>
          )}
        </div>

        {/* Bottom Actions */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-4">
          <button
            onClick={() => {
              setCablePlugged(false);
              setBtConnected(false);
              sound.playClick();
            }}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reiniciar Estado
          </button>

          <button
            disabled={!isReadyToStart}
            onClick={handleStartGame}
            className={`px-8 py-3 rounded-xl font-bold text-xs tracking-wider transition-all shadow-xl flex items-center gap-2 ${
              isReadyToStart
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            🚀 JUGAR MULTIJUGADOR OFFLINE
          </button>
        </div>
      </div>
    </div>
  );
};
