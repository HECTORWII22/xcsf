/**
 * Cargo Master 3D - Types & Interfaces
 */

export type GameState = 
  | 'TITLE'
  | 'LEVEL_SELECT'
  | 'DRIVING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER'
  | 'USB_LINK'
  | 'PLUGIN_MANAGER'
  | 'ACTUALIZM_CONSOLE';

export type VersionNumber = '1.0.0' | '5.0.0';

export type WeatherType = 'sunny' | 'rain' | 'sandstorm' | 'snow';

export interface WeatherState {
  type: WeatherType;
  name: string;
  icon: string;
  gripMultiplier: number;
  windForce: number;      // -1 to 1 lateral push
  visibility: number;     // 0.2 to 1.0
  rainIntensity: number;  // 0 to 1
  snowIntensity: number;  // 0 to 1
  dustIntensity: number;  // 0 to 1
  temperatureC: number;
}

export interface DriverPlugin {
  id: string;
  characterId?: string; // Driver internal 3D model ID (e.g., 'mb_mii_m', 'ma_mii_m', 'lb_mii_m')
  name: string;
  title: string;
  avatarUrl: string;
  bio: string;
  minVersion: VersionNumber;
  stats: {
    speed: number;       // 1 - 100
    grip: number;        // 1 - 100
    retention: number;   // drift stability 1 - 100
    craneSpeed: number;  // turbo charge 1 - 100
    torque: number;      // 1 - 100
  };
  customScript?: string;
  isCustom?: boolean;
  mkwiiSource?: boolean;
  mkwiiGameId?: string;   // e.g. "RMCE01" (Mario Kart Wii USA)
  mkwiiVehicle?: string;  // e.g. "Flame Runner", "Mach Bike", "Wild Wing"
  primaryColor?: string;
}

export interface TruckConfig {
  id: string;
  name: string;
  type: 'go_kart' | 'cyber_hauler';
  color: string;
  enginePower: number;
  suspensionStiffness: number;
  minVersion: VersionNumber;
}

export interface LevelConfig {
  id: string;
  name: string;
  terrainType: 'mountain' | 'mud' | 'desert' | 'city' | 'mall';
  minimapUrl?: string;
  description: string;
  distanceMeters: number;
  timeLimitSec: number;
  hazardLevel: 'Easy' | 'Medium' | 'Hard' | 'Extreme';
  colorTheme: {
    sky: string;
    ground: string;
    accent: string;
  };
}

export interface ActualizmPatch {
  fileName: '.actualizm.png';
  versionFrom: VersionNumber;
  versionTo: VersionNumber;
  timestamp: number;
  sizeKb: number;
  checksum: string;
  featureUnlocks: string[];
  dataUrl?: string;
}

export interface USBLinkState {
  connected: boolean;
  mode: 'cable_link' | 'otg_serial' | 'split_screen' | 'p2p_sim' | 'bluetooth_p2p';
  myVersion: VersionNumber;
  peerVersion: VersionNumber;
  transferProgress: number; // 0 to 100
  transferringFile?: string;
  patchApplied: boolean;
  peerDriver?: DriverPlugin;
  peerTruck?: TruckConfig;
}

export type KartItemType = 'banana' | 'red_shell' | 'mushroom' | 'star' | 'lightning' | 'tnt_bomb' | 'fake_box';

export interface KartItem {
  type: KartItemType;
  name: string;
  icon: string;
  imageUrl?: string;
  description: string;
}

export interface RaceStandingEntry {
  id: string;
  characterId: string;
  name: string;
  position: number;
  progressPct: number;
  lapProgressPct?: number;
  isPlayer: boolean;
  color: string;
}

export interface RaceProgress {
  lap: number;
  totalLaps: number;
  position: number;       // 1 - 13
  heldItem: KartItem | null;
  isInvincible: boolean;
  isShrunk: boolean;
  isDrifting: boolean;
  driftSparks: 'none' | 'blue' | 'orange';
  standings?: RaceStandingEntry[];
  gameMode?: GameMode;
  balloonsLeft?: number;
  battleScore?: number;
  timeRemainingSec?: number;
  checkpointsPassed?: number;
  totalCheckpoints?: number;
  mushroomsLeft?: number;
}

export interface DrivingInputs {
  accelerate: number; // 0 to 1
  brake: number;      // 0 to 1
  steering: number;   // -1 to 1
  horn: boolean;
  winch: boolean;
  handbrake: boolean;
  drift: boolean;
  useItem: boolean;
}

export type EngineCC = '50cc' | '100cc' | '150cc' | 'Mirror';

export type GameMode = 'grand_prix' | 'vs_race' | 'time_trial' | 'balloon_battle';

export type TrophyRank = 'gold' | 'silver' | 'bronze' | 'none';

export interface DriverLicense {
  id: string;
  slotNumber: 1 | 2 | 3 | 4;
  playerName: string;
  characterId: string;
  vrPoints: number;
  racesCompleted: number;
  firstPlaceWins: number;
  createdAt: string;
  trophies: Record<EngineCC, Record<string, TrophyRank>>;
}


