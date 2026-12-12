/**
 * Kart 3D GP - Driver License & Engine CC Class System
 * Persists up to 4 driver licenses with 50cc / 100cc / 150cc / Mirror trophy matrices.
 */

import { DriverLicense, EngineCC, GameMode, TrophyRank } from './types';
import { LEVELS } from './levels';

const LICENSES_STORAGE_KEY = 'kart_3d_gp_licenses_v1';
const ACTIVE_LICENSE_STORAGE_KEY = 'kart_3d_gp_active_license_v1';
const TIME_TRIAL_STORAGE_KEY = 'rejh_kart_time_trials_v1';

export interface GameModeSpec {
  id: GameMode;
  name: string;
  subtitle: string;
  badge: string;
}

export const GAME_MODES: GameModeSpec[] = [
  {
    id: 'grand_prix',
    name: 'Grand Prix',
    subtitle: 'Copa 1 vs 12 Bots · Trofeos y VR',
    badge: 'COPA',
  },
  {
    id: 'vs_race',
    name: 'Carrera VS',
    subtitle: 'Duelo rápido 1 vs 12 Bots con objetos extra',
    badge: 'VS',
  },
  {
    id: 'time_trial',
    name: 'Contrarreloj',
    subtitle: 'Solo contra el crono · 3 Champiñones Turbo',
    badge: 'CRONO',
  },
  {
    id: 'balloon_battle',
    name: 'Batalla de Globos',
    subtitle: '3 globos por kart · Explota globos rivales',
    badge: 'BATALLA',
  },
];

export interface EngineClassSpec {
  id: EngineCC;
  label: string;
  subtitle: string;
  speedMultiplier: number;
  aiSpeedMultiplier: number;
  mirror: boolean;
  badgeColor: string;
}

export const ENGINE_CLASS_ORDER: EngineCC[] = ['50cc', '100cc', '150cc', 'Mirror'];

export const ENGINE_CLASSES: Record<EngineCC, EngineClassSpec> = {
  '50cc': {
    id: '50cc',
    label: '50cc',
    subtitle: 'Ritmo suave',
    speedMultiplier: 0.80,
    aiSpeedMultiplier: 0.82,
    mirror: false,
    badgeColor: '#38bdf8',
  },
  '100cc': {
    id: '100cc',
    label: '100cc',
    subtitle: 'Velocidad GP',
    speedMultiplier: 0.94,
    aiSpeedMultiplier: 0.95,
    mirror: false,
    badgeColor: '#22c55e',
  },
  '150cc': {
    id: '150cc',
    label: '150cc',
    subtitle: 'Máxima potencia',
    speedMultiplier: 1.08,
    aiSpeedMultiplier: 1.06,
    mirror: false,
    badgeColor: '#f59e0b',
  },
  Mirror: {
    id: 'Mirror',
    label: 'Mirror',
    subtitle: 'Pista invertida 150cc',
    speedMultiplier: 1.10,
    aiSpeedMultiplier: 1.08,
    mirror: true,
    badgeColor: '#a855f7',
  },
};

export interface CupEmblem {
  levelId: string;
  shortName: string;
  emoji: string;
  accent: string;
}

export const CUP_EMBLEMS: Record<string, CupEmblem> = {
  mountain_pass: {
    levelId: 'mountain_pass',
    shortName: 'Montaña',
    emoji: '🏔️',
    accent: '#ef4444',
  },
  muddy_river: {
    levelId: 'muddy_river',
    shortName: 'Pantano',
    emoji: '🍀',
    accent: '#22c55e',
  },
  desert_canyon: {
    levelId: 'desert_canyon',
    shortName: 'Desierto',
    emoji: '⭐',
    accent: '#eab308',
  },
  city_port: {
    levelId: 'city_port',
    shortName: 'Puerto',
    emoji: '👑',
    accent: '#38bdf8',
  },
  centro_comercial_gp: {
    levelId: 'centro_comercial_gp',
    shortName: 'Plaza GP',
    emoji: '🏬',
    accent: '#ec4899',
  },
};

function createEmptyTrophyGrid(fillRank: TrophyRank = 'none'): Record<EngineCC, Record<string, TrophyRank>> {
  const grid = {} as Record<EngineCC, Record<string, TrophyRank>>;
  ENGINE_CLASS_ORDER.forEach((cc) => {
    grid[cc] = {};
    LEVELS.forEach((lvl) => {
      grid[cc][lvl.id] = fillRank;
    });
  });
  return grid;
}

export function createDefaultLicenses(): DriverLicense[] {
  const slot1Trophies = createEmptyTrophyGrid('none');
  // Give starter player a bronze/gold sample on 50cc so the card immediately feels alive
  slot1Trophies['50cc']['mountain_pass'] = 'gold';
  slot1Trophies['50cc']['muddy_river'] = 'silver';

  const exampleGoldTrophies = createEmptyTrophyGrid('gold');

  return [
    {
      id: 'license_slot_1',
      slotNumber: 1,
      playerName: 'Piloto GP',
      characterId: 'mb_mii_m',
      vrPoints: 5150,
      racesCompleted: 2,
      firstPlaceWins: 1,
      createdAt: new Date().toISOString(),
      trophies: slot1Trophies,
    },
    {
      id: 'license_slot_2',
      slotNumber: 2,
      playerName: 'Dardery',
      characterId: 'lb_mii_f',
      vrPoints: 9999,
      racesCompleted: 48,
      firstPlaceWins: 40,
      createdAt: new Date().toISOString(),
      trophies: exampleGoldTrophies,
    },
    {
      id: 'license_slot_3',
      slotNumber: 3,
      playerName: 'Nova Apex',
      characterId: 'mb_mii_f',
      vrPoints: 5000,
      racesCompleted: 0,
      firstPlaceWins: 0,
      createdAt: new Date().toISOString(),
      trophies: createEmptyTrophyGrid('none'),
    },
    {
      id: 'license_slot_4',
      slotNumber: 4,
      playerName: 'Lado Turbo',
      characterId: 'sa_koopa_m',
      vrPoints: 5000,
      racesCompleted: 0,
      firstPlaceWins: 0,
      createdAt: new Date().toISOString(),
      trophies: createEmptyTrophyGrid('none'),
    },
  ];
}

function normalizeLicense(raw: DriverLicense): DriverLicense {
  const grid = createEmptyTrophyGrid('none');
  ENGINE_CLASS_ORDER.forEach((cc) => {
    LEVELS.forEach((lvl) => {
      const existing = raw.trophies?.[cc]?.[lvl.id];
      if (existing === 'gold' || existing === 'silver' || existing === 'bronze' || existing === 'none') {
        grid[cc][lvl.id] = existing;
      }
    });
  });
  return {
    ...raw,
    trophies: grid,
  };
}

export function getStoredLicenses(): DriverLicense[] {
  try {
    const raw = localStorage.getItem(LICENSES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DriverLicense[];
      if (Array.isArray(parsed) && parsed.length === 4) {
        return parsed.map(normalizeLicense);
      }
    }
  } catch {
    // ignore storage errors
  }
  const defaults = createDefaultLicenses();
  saveLicenses(defaults);
  return defaults;
}

export function saveLicenses(list: DriverLicense[]): void {
  try {
    localStorage.setItem(LICENSES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function getActiveLicenseId(): string {
  try {
    const id = localStorage.getItem(ACTIVE_LICENSE_STORAGE_KEY);
    if (id) return id;
  } catch {
    // ignore
  }
  return 'license_slot_1';
}

export function setActiveLicenseId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_LICENSE_STORAGE_KEY, id);
  } catch {
    // ignore
  }
}

export function updateLicense(updated: DriverLicense): DriverLicense[] {
  const list = getStoredLicenses().map((lic) => (lic.id === updated.id ? normalizeLicense(updated) : lic));
  saveLicenses(list);
  return list;
}

export function resetLicenseSlot(licenseId: string): DriverLicense[] {
  const defaults = createDefaultLicenses();
  const list = getStoredLicenses().map((lic) => {
    if (lic.id !== licenseId) return lic;
    const def = defaults.find((d) => d.id === licenseId);
    return {
      ...lic,
      playerName: def ? def.playerName : `Licencia ${lic.slotNumber}`,
      vrPoints: 5000,
      racesCompleted: 0,
      firstPlaceWins: 0,
      trophies: createEmptyTrophyGrid('none'),
    };
  });
  saveLicenses(list);
  return list;
}

const RANK_WEIGHT: Record<TrophyRank, number> = {
  none: 0,
  bronze: 1,
  silver: 2,
  gold: 3,
};

export function getTrophyForPosition(position: number): TrophyRank {
  if (position === 1) return 'gold';
  if (position === 2) return 'silver';
  if (position === 3) return 'bronze';
  return 'none';
}

export function getLicenseStarRank(license: DriverLicense): '' | '★' | '★★' | '★★★' {
  let goldCount = 0;
  let totalSlots = 0;
  let allBronzeOrBetter = true;

  ENGINE_CLASS_ORDER.forEach((cc) => {
    LEVELS.forEach((lvl) => {
      totalSlots += 1;
      const rank = license.trophies?.[cc]?.[lvl.id] || 'none';
      if (rank === 'gold') goldCount += 1;
      if (rank === 'none') allBronzeOrBetter = false;
    });
  });

  if (goldCount >= totalSlots && totalSlots > 0) return '★★★';
  if (goldCount >= Math.ceil(totalSlots * 0.6)) return '★★';
  if (allBronzeOrBetter || goldCount >= 4) return '★';
  return '';
}

export function recordRaceResultToLicense(
  licenseId: string,
  cc: EngineCC,
  levelId: string,
  position: number,
  _score: number,
  activeCharacterId?: string
): { updatedList: DriverLicense[]; earnedTrophy: TrophyRank; vrDelta: number } {
  const earnedTrophy = getTrophyForPosition(position);
  const vrDelta =
    position === 1
      ? 145
      : position === 2
      ? 95
      : position === 3
      ? 65
      : position <= 6
      ? 25
      : position <= 9
      ? -15
      : -45;

  const list = getStoredLicenses().map((lic) => {
    if (lic.id !== licenseId) return lic;

    const currentRank = lic.trophies?.[cc]?.[levelId] || 'none';
    const nextRank = RANK_WEIGHT[earnedTrophy] > RANK_WEIGHT[currentRank] ? earnedTrophy : currentRank;

    const nextTrophies: Record<EngineCC, Record<string, TrophyRank>> = {
      ...lic.trophies,
      [cc]: {
        ...lic.trophies[cc],
        [levelId]: nextRank,
      },
    };

    return {
      ...lic,
      characterId: activeCharacterId || lic.characterId,
      vrPoints: Math.max(1000, Math.min(9999, lic.vrPoints + vrDelta)),
      racesCompleted: lic.racesCompleted + 1,
      firstPlaceWins: lic.firstPlaceWins + (position === 1 ? 1 : 0),
      trophies: nextTrophies,
    };
  });

  saveLicenses(list);
  return { updatedList: list, earnedTrophy, vrDelta };
}

export function getTimeTrialRecord(levelId: string, cc: EngineCC): number | null {
  try {
    const raw = localStorage.getItem(TIME_TRIAL_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Record<string, number>;
    const key = `${levelId}_${cc}`;
    return typeof data[key] === 'number' ? data[key] : null;
  } catch {
    return null;
  }
}

export function saveTimeTrialRecord(levelId: string, cc: EngineCC, timeSec: number): { bestTimeSec: number; isNewRecord: boolean } {
  const prev = getTimeTrialRecord(levelId, cc);
  const isNewRecord = prev === null || timeSec < prev;
  const bestTimeSec = isNewRecord ? timeSec : prev;
  try {
    const raw = localStorage.getItem(TIME_TRIAL_STORAGE_KEY);
    const data: Record<string, number> = raw ? JSON.parse(raw) : {};
    data[`${levelId}_${cc}`] = bestTimeSec;
    localStorage.setItem(TIME_TRIAL_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
  return { bestTimeSec, isNewRecord };
}

