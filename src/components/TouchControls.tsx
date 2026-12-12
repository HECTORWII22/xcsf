/**
 * Mobile Touch, Wii-Style Steering Wheel, Motion Gyro, Gamepad & PC Keyboard Racing Controls
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DrivingInputs, KartItem } from '../game/types';
import { Gamepad2, Smartphone, Volume2, VolumeX } from 'lucide-react';

interface TouchControlsProps {
  onDrivingInputs: (inputs: Partial<DrivingInputs>) => void;
  onToggleMute: () => void;
  isMuted: boolean;
  heldItem?: KartItem | null;
}

type SteerMode = 'wheel' | 'buttons';

export const TouchControls: React.FC<TouchControlsProps> = ({
  onDrivingInputs,
  onToggleMute,
  isMuted,
  heldItem,
}) => {
  const [steeringVal, setSteeringVal] = useState<number>(0);
  const [isAccelerating, setIsAccelerating] = useState<boolean>(false);
  const [isBraking, setIsBraking] = useState<boolean>(false);
  const [isDrifting, setIsDrifting] = useState<boolean>(false);
  const [steerMode, setSteerMode] = useState<SteerMode>('wheel');
  const [gyroEnabled, setGyroEnabled] = useState<boolean>(false);
  const [gamepadConnected, setGamepadConnected] = useState<boolean>(false);
  const [isDraggingWheel, setIsDraggingWheel] = useState<boolean>(false);

  const wheelRef = useRef<HTMLDivElement>(null);
  const activeWheelPointerId = useRef<number | null>(null);
  const latestInputsCallback = useRef(onDrivingInputs);
  latestInputsCallback.current = onDrivingInputs;

  const triggerVibrate = (pattern: number | number[] = 30) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // ignore unsupported vibration API
      }
    }
  };

  // PC Keyboard Input Listener (W, A, S, D, Arrows, Shift, Space, E, H)
  useEffect(() => {
    const activeKeys = new Set<string>();

    const updateInputs = () => {
      const isLeft = activeKeys.has('a') || activeKeys.has('keya') || activeKeys.has('arrowleft');
      const isRight = activeKeys.has('d') || activeKeys.has('keyd') || activeKeys.has('arrowright');
      const isUp = activeKeys.has('w') || activeKeys.has('keyw') || activeKeys.has('arrowup');
      const isDown = activeKeys.has('s') || activeKeys.has('keys') || activeKeys.has('arrowdown');
      const isDrift =
        activeKeys.has('shift') ||
        activeKeys.has('shiftleft') ||
        activeKeys.has('shiftright') ||
        activeKeys.has(' ');
      const isItem =
        activeKeys.has('e') || activeKeys.has('keye') || activeKeys.has('f') || activeKeys.has('enter');
      const isHorn = activeKeys.has('h');

      let steering = 0;
      if (isLeft) steering -= 1;
      if (isRight) steering += 1;

      setSteeringVal(steering);
      setIsAccelerating(isUp);
      setIsBraking(isDown);
      setIsDrifting(isDrift);

      latestInputsCallback.current({
        steering,
        accelerate: isUp ? 1 : 0,
        brake: isDown ? 1 : 0,
        drift: isDrift,
        useItem: isItem,
        horn: isHorn,
      });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      activeKeys.add(e.key.toLowerCase());
      updateInputs();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      activeKeys.delete(e.key.toLowerCase());
      updateInputs();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Physical Gamepad / Mando USB & Bluetooth Polling
  useEffect(() => {
    let rafId = 0;
    let wasGamepadActive = false;

    const onConnect = () => setGamepadConnected(true);
    const onDisconnect = () => {
      const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
      setGamepadConnected(pads.length > 0);
    };

    window.addEventListener('gamepadconnected', onConnect);
    window.addEventListener('gamepaddisconnected', onDisconnect);

    // Check already connected gamepads
    if (typeof navigator !== 'undefined' && navigator.getGamepads) {
      const pads = Array.from(navigator.getGamepads()).filter(Boolean);
      if (pads.length > 0) setGamepadConnected(true);
    }

    const pollGamepad = () => {
      if (typeof navigator !== 'undefined' && navigator.getGamepads) {
        const pads = navigator.getGamepads();
        const pad = pads ? Array.from(pads).find((p) => p && p.connected) : null;

        if (pad) {
          const rawAxisX = pad.axes[0] ?? 0;
          const dpadLeft = pad.buttons[14]?.pressed;
          const dpadRight = pad.buttons[15]?.pressed;
          let steer = Math.abs(rawAxisX) > 0.14 ? rawAxisX : 0;
          if (dpadLeft) steer = -1;
          if (dpadRight) steer = 1;
          steer = Math.max(-1, Math.min(1, steer));

          const accel = pad.buttons[0]?.pressed || (pad.buttons[7]?.value ?? 0) > 0.15 ? 1 : 0;
          const brake = pad.buttons[1]?.pressed || (pad.buttons[6]?.value ?? 0) > 0.15 ? 1 : 0;
          const drift = Boolean(pad.buttons[5]?.pressed || pad.buttons[2]?.pressed);
          const useItem = Boolean(pad.buttons[4]?.pressed || pad.buttons[3]?.pressed);
          const horn = Boolean(pad.buttons[11]?.pressed || pad.buttons[8]?.pressed);

          const hasActiveInput =
            Math.abs(steer) > 0.01 || accel > 0 || brake > 0 || drift || useItem || horn;

          if (hasActiveInput) {
            wasGamepadActive = true;
            setSteeringVal(steer);
            setIsAccelerating(accel > 0);
            setIsBraking(brake > 0);
            setIsDrifting(drift);
            latestInputsCallback.current({
              steering: steer,
              accelerate: accel,
              brake,
              drift,
              useItem,
              horn,
            });
          } else if (wasGamepadActive) {
            wasGamepadActive = false;
            setSteeringVal(0);
            setIsAccelerating(false);
            setIsBraking(false);
            setIsDrifting(false);
            latestInputsCallback.current({
              steering: 0,
              accelerate: 0,
              brake: 0,
              drift: false,
              useItem: false,
              horn: false,
            });
          }
        }
      }

      rafId = requestAnimationFrame(pollGamepad);
    };

    rafId = requestAnimationFrame(pollGamepad);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', onConnect);
      window.removeEventListener('gamepaddisconnected', onDisconnect);
    };
  }, []);

  // Optional Mobile Motion Tilt (Wii Wheel Gyro Mode)
  useEffect(() => {
    if (!gyroEnabled) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      // Landscape vs Portrait tilt handling
      const isLandscape = window.innerWidth > window.innerHeight;
      const rawTilt = isLandscape ? event.beta ?? 0 : event.gamma ?? 0;
      const clampedDeg = Math.max(-35, Math.min(35, rawTilt));
      const deadzone = 4;
      let steer = 0;
      if (Math.abs(clampedDeg) > deadzone) {
        steer = (clampedDeg - Math.sign(clampedDeg) * deadzone) / (35 - deadzone);
      }
      steer = Math.max(-1, Math.min(1, steer));
      setSteeringVal(steer);
      latestInputsCallback.current({ steering: steer });
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [gyroEnabled]);

  const toggleGyro = async () => {
    if (gyroEnabled) {
      setGyroEnabled(false);
      setSteeringVal(0);
      onDrivingInputs({ steering: 0 });
      return;
    }

    // Request permission on iOS 13+ if required
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (DevOrient && typeof DevOrient.requestPermission === 'function') {
      try {
        const res = await DevOrient.requestPermission();
        if (res !== 'granted') return;
      } catch {
        return;
      }
    }

    setGyroEnabled(true);
    triggerVibrate(25);
  };

  // Virtual Wii Wheel Pointer Drag & Tap Steering
  const updateWheelFromPointer = useCallback(
    (clientX: number) => {
      const el = wheelRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const maxOffset = rect.width * 0.34;
      const raw = (clientX - centerX) / Math.max(1, maxOffset);
      const clamped = Math.max(-1, Math.min(1, raw));
      // Small center deadzone only if user touches right at center; side taps snap crisply
      const val = Math.abs(clamped) < 0.06 ? 0 : clamped;
      setSteeringVal(val);
      latestInputsCallback.current({ steering: val });
    },
    []
  );

  const handleWheelPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    activeWheelPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingWheel(true);
    updateWheelFromPointer(e.clientX);
    triggerVibrate(15);
  };

  const handleWheelPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeWheelPointerId.current !== e.pointerId) return;
    updateWheelFromPointer(e.clientX);
  };

  const handleWheelPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeWheelPointerId.current !== e.pointerId) return;
    activeWheelPointerId.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDraggingWheel(false);
    setSteeringVal(0);
    latestInputsCallback.current({ steering: 0 });
  };

  // Discrete Button Steering Handlers
  const handleSteerLeft = (pressed: boolean) => {
    const val = pressed ? -1 : 0;
    setSteeringVal(val);
    onDrivingInputs({ steering: val });
    if (pressed) triggerVibrate(15);
  };

  const handleSteerRight = (pressed: boolean) => {
    const val = pressed ? 1 : 0;
    setSteeringVal(val);
    onDrivingInputs({ steering: val });
    if (pressed) triggerVibrate(15);
  };

  const handleAccel = (pressed: boolean) => {
    setIsAccelerating(pressed);
    onDrivingInputs({ accelerate: pressed ? 1 : 0 });
    if (pressed) triggerVibrate(20);
  };

  const handleBrake = (pressed: boolean) => {
    setIsBraking(pressed);
    onDrivingInputs({ brake: pressed ? 1 : 0 });
    if (pressed) triggerVibrate(25);
  };

  const handleDrift = (pressed: boolean) => {
    setIsDrifting(pressed);
    onDrivingInputs({ drift: pressed });
    if (pressed) triggerVibrate(20);
  };

  const handleHorn = () => {
    onDrivingInputs({ horn: true });
    triggerVibrate([40, 30, 60]);
  };

  const wheelAngleDeg = steeringVal * 145;

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-3 sm:p-4 select-none">
      {/* Top Utility Buttons */}
      <div className="flex items-center justify-between w-full pointer-events-auto">
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleMute}
            className="min-h-[44px] min-w-[44px] p-3 bg-slate-900/85 backdrop-blur border border-slate-700/60 rounded-xl text-slate-200 hover:text-white active:scale-95 transition-all shadow-lg flex items-center justify-center"
            title="Sonido"
          >
            {isMuted ? (
              <VolumeX className="w-5 h-5 text-rose-400" />
            ) : (
              <Volume2 className="w-5 h-5 text-emerald-400" />
            )}
          </button>

          {gamepadConnected && (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-2 bg-slate-900/85 backdrop-blur border border-cyan-500/40 rounded-xl text-[11px] font-semibold text-cyan-300 shadow-lg">
              <Gamepad2 className="w-4 h-4 text-cyan-400" />
              <span>Mando Activo</span>
            </div>
          )}
        </div>

        <button
          onClick={handleHorn}
          className="min-h-[44px] px-3.5 py-2.5 bg-amber-600/90 active:scale-95 text-amber-100 font-bold rounded-xl shadow-lg border border-amber-400/60 flex items-center gap-1.5 text-xs tracking-wider"
        >
          📢 CLAXON [H]
        </button>
      </div>

      {/* Bottom Controller Cluster: Left Steering Wheel ("El Mando") + Right Pedals */}
      <div className="w-full flex justify-between items-end pointer-events-auto pb-2 sm:pb-4">
        {/* Left Zone: Steering Wheel Controller + Mode Switcher + Drift */}
        <div className="flex flex-col items-start gap-2">
          {/* Compact Controller Mode Bar */}
          <div className="flex items-center gap-1.5 bg-slate-900/90 backdrop-blur border border-slate-700/80 rounded-xl p-1 shadow-xl">
            <button
              onClick={() => setSteerMode(steerMode === 'wheel' ? 'buttons' : 'wheel')}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                steerMode === 'wheel'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Cambiar entre Volante táctil y Botones"
            >
              <img
                src="./assets/aistudio/image_1dcc43ea.png"
                alt="Volante"
                className="w-4 h-4 rounded-full object-contain bg-white"
              />
              <span>{steerMode === 'wheel' ? 'Volante' : 'Botones'}</span>
            </button>

            <button
              onClick={toggleGyro}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                gyroEnabled
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Activar inclinación con sensor giroscópico"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Giro</span>
            </button>
          </div>

          <div className="flex gap-2.5 items-end">
            {steerMode === 'wheel' ? (
              /* Interactive Rotary Steering Wheel ("El Mando") */
              <div className="relative flex flex-col items-center">
                <div
                  ref={wheelRef}
                  onPointerDown={handleWheelPointerDown}
                  onPointerMove={handleWheelPointerMove}
                  onPointerUp={handleWheelPointerEnd}
                  onPointerCancel={handleWheelPointerEnd}
                  className={`relative w-36 h-36 sm:w-44 sm:h-44 rounded-full touch-none cursor-grab active:cursor-grabbing flex items-center justify-center border-2 backdrop-blur-md transition-colors ${
                    Math.abs(steeringVal) > 0.06
                      ? 'bg-slate-900/90 border-cyan-400 shadow-[0_0_28px_rgba(6,182,212,0.55)]'
                      : 'bg-slate-900/80 border-slate-600/80 shadow-2xl'
                  }`}
                >
                  {/* Side Steering Key Hints */}
                  <span
                    className={`absolute left-2 text-[10px] font-mono font-black pointer-events-none transition-opacity ${
                      steeringVal < -0.1 ? 'text-cyan-300 opacity-100' : 'text-slate-400 opacity-60'
                    }`}
                  >
                    ◄A
                  </span>
                  <span
                    className={`absolute right-2 text-[10px] font-mono font-black pointer-events-none transition-opacity ${
                      steeringVal > 0.1 ? 'text-cyan-300 opacity-100' : 'text-slate-400 opacity-60'
                    }`}
                  >
                    D►
                  </span>

                  {/* Rotating Wii Steering Wheel Asset */}
                  <div
                    style={{ transform: `rotate(${wheelAngleDeg}deg)` }}
                    className={`w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-white/95 p-1 shadow-inner border-2 border-slate-950/80 flex items-center justify-center pointer-events-none ${
                      isDraggingWheel ? 'transition-none' : 'transition-transform duration-150 ease-out'
                    }`}
                  >
                    <img
                      src="./assets/aistudio/image_1dcc43ea.png"
                      alt="Mando Volante"
                      draggable={false}
                      className="w-full h-full object-contain rounded-full select-none pointer-events-none"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* Classic Left / Right Buttons */
              <div className="flex gap-2 items-end">
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleSteerLeft(true);
                  }}
                  onPointerUp={() => handleSteerLeft(false)}
                  onPointerLeave={() => handleSteerLeft(false)}
                  onPointerCancel={() => handleSteerLeft(false)}
                  className={`w-18 h-18 rounded-2xl border-2 touch-none flex flex-col items-center justify-center text-xl font-black text-white shadow-2xl transition-all ${
                    steeringVal < 0 ? 'bg-amber-500 border-amber-300 scale-105' : 'bg-slate-900/90 border-slate-700'
                  }`}
                >
                  <span>◄</span>
                  <span className="text-[10px] font-mono font-bold text-amber-300">[A]</span>
                </button>
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleSteerRight(true);
                  }}
                  onPointerUp={() => handleSteerRight(false)}
                  onPointerLeave={() => handleSteerRight(false)}
                  onPointerCancel={() => handleSteerRight(false)}
                  className={`w-18 h-18 rounded-2xl border-2 touch-none flex flex-col items-center justify-center text-xl font-black text-white shadow-2xl transition-all ${
                    steeringVal > 0 ? 'bg-amber-500 border-amber-300 scale-105' : 'bg-slate-900/90 border-slate-700'
                  }`}
                >
                  <span>►</span>
                  <span className="text-[10px] font-mono font-bold text-amber-300">[D]</span>
                </button>
              </div>
            )}

            {/* Drift / Mini-Turbo Button */}
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                handleDrift(true);
              }}
              onPointerUp={() => handleDrift(false)}
              onPointerLeave={() => handleDrift(false)}
              onPointerCancel={() => handleDrift(false)}
              className={`w-16 h-16 sm:w-18 sm:h-18 touch-none rounded-2xl border-2 flex flex-col items-center justify-center font-bold text-[10px] text-white shadow-2xl transition-all ${
                isDrifting
                  ? 'bg-indigo-500 border-indigo-200 scale-105'
                  : 'bg-indigo-600/95 border-indigo-400 active:bg-indigo-500'
              }`}
            >
              <span className="text-base">💨</span>
              <span>DRIFT</span>
              <span className="text-[9px] font-mono text-indigo-200">[SHIFT]</span>
            </button>
          </div>
        </div>

        {/* Right Zone: Use Item & Throttle/Brake Pedals */}
        <div className="flex gap-2 sm:gap-3 items-end">
          {/* ITEM USE BUTTON */}
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              onDrivingInputs({ useItem: true });
              triggerVibrate([30, 40]);
            }}
            onPointerUp={() => onDrivingInputs({ useItem: false })}
            onPointerCancel={() => onDrivingInputs({ useItem: false })}
            className="w-16 h-16 sm:w-20 sm:h-20 touch-none bg-amber-500 active:bg-amber-400 border-2 border-amber-300 rounded-2xl flex flex-col items-center justify-center font-black text-xs text-slate-950 shadow-2xl active:scale-95 transition-all overflow-hidden"
          >
            {heldItem?.imageUrl ? (
              <img
                src={heldItem.imageUrl}
                alt={heldItem.name}
                className="w-7 h-7 sm:w-8 sm:h-8 object-contain rounded"
              />
            ) : (
              <span className="text-lg">{heldItem?.icon || '🎁'}</span>
            )}
            <span>ITEM</span>
            <span className="text-[9px] font-mono text-amber-950 font-extrabold">[E/ESP]</span>
          </button>

          {/* Brake / Reverse Pedal */}
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              handleBrake(true);
            }}
            onPointerUp={() => handleBrake(false)}
            onPointerLeave={() => handleBrake(false)}
            onPointerCancel={() => handleBrake(false)}
            className={`w-16 h-20 sm:w-18 sm:h-22 touch-none rounded-2xl border-2 flex flex-col items-center justify-center font-bold text-xs shadow-2xl transition-all ${
              isBraking ? 'bg-rose-600 border-rose-300 scale-105 text-white' : 'bg-slate-900/90 border-slate-700 text-slate-300'
            }`}
          >
            <span className="text-lg">🛑</span>
            <span className="mt-0.5">FRENO</span>
            <span className="text-[9px] font-mono text-rose-300">[S]</span>
          </button>

          {/* Accelerator Pedal */}
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              handleAccel(true);
            }}
            onPointerUp={() => handleAccel(false)}
            onPointerLeave={() => handleAccel(false)}
            onPointerCancel={() => handleAccel(false)}
            className={`w-18 h-24 sm:w-20 sm:h-28 touch-none rounded-2xl border-2 flex flex-col items-center justify-center font-extrabold text-sm shadow-2xl transition-all ${
              isAccelerating
                ? 'bg-emerald-500 border-emerald-300 scale-105 text-white'
                : 'bg-emerald-700/90 border-emerald-500 text-emerald-100'
            }`}
          >
            <span className="text-xl">⚡</span>
            <span className="mt-0.5">GAS</span>
            <span className="text-[10px] font-mono text-emerald-200">[W]</span>
          </button>
        </div>
      </div>
    </div>
  );
};
