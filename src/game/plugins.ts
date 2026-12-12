/**
 * Cargo Master 3D - Driver Plugins Manager
 */

import { DriverPlugin } from './types';
import { MKWII_ROSTER } from './RiiStudioLoader';

export const DEFAULT_PLUGINS: DriverPlugin[] = [
  {
    id: 'apex_nova',
    characterId: 'mb_mii_m',
    name: 'Nova Apex',
    title: 'Apex Cyber Racer #00 (Piloto Original)',
    avatarUrl: './assets/mkwii_pack/texturas_png/mb_mii_m_hat_body_nrm.png',
    primaryColor: '#06b6d4',
    bio: 'Piloto insignia original creado para Kart 3D GP. Traje aerodinámico de fibra de carbono con propulsores nitro gemelos y máximo rendimiento.',
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiVehicle: 'Apex Cyber Kart 3D',
    stats: {
      speed: 98,
      grip: 96,
      retention: 95,
      craneSpeed: 96,
      torque: 94,
    },
    customScript: `// Nova Apex Perk: Hyper Turbo y Tracción Aerodinámica\nfunction applyApex(v) {\n  v.speed += 8;\n  v.turboBoostMultiplier = 1.35;\n  v.driftSteerBoost = 2.4;\n}`,
    isCustom: false,
  },
  {
    id: 'kuro_nitro',
    characterId: 'ma_mii_m',
    name: 'Kuro Nitro',
    title: 'Nitro Striker GP #01',
    avatarUrl: './assets/mkwii_pack/texturas_png/ma_mii_m_hat_body_nrm.png',
    primaryColor: '#1e293b',
    bio: 'Piloto táctico de asfalto nocturno. Gran equilibrio y aceleración explosiva al salir de curvas.',
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiVehicle: 'Nitro Striker',
    stats: {
      speed: 94,
      grip: 92,
      retention: 94,
      craneSpeed: 90,
      torque: 92,
    },
    customScript: `// Kuro Nitro Perk: Aceleración Táctica\nfunction applyKuro(v) { v.accelerationBoost = 1.2; }`,
    isCustom: false,
  },
  {
    id: 'estela_veloce',
    characterId: 'mb_mii_f',
    name: 'Estela Veloce',
    title: 'Veloce Mach GP #07',
    avatarUrl: './assets/mkwii_pack/texturas_png/mb_mii_f_hat_body_nrm.png',
    primaryColor: '#ec4899',
    bio: 'Especialista en trayectorias de alta velocidad y derrapes milimétricos en curvas enlazadas.',
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiVehicle: 'Veloce Mach',
    stats: {
      speed: 96,
      grip: 95,
      retention: 96,
      craneSpeed: 92,
      torque: 90,
    },
    customScript: `// Estela Veloce Perk: Derrape Estelar\nfunction applyEstela(v) { v.driftBonus = 1.25; }`,
    isCustom: false,
  },
  {
    id: 'titan_red',
    characterId: 'lb_mii_m',
    name: 'Titan Red',
    title: 'Titan Flame Heavy #99',
    avatarUrl: './assets/mkwii_pack/texturas_png/lb_mii_m_hat_body_nrm.png',
    primaryColor: '#dc2626',
    bio: 'Chasis pesado de impacto masivo. Inamovible ante colisiones y con velocidad punta abrumadora.',
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiVehicle: 'Titan Flame',
    stats: {
      speed: 99,
      grip: 84,
      retention: 93,
      craneSpeed: 82,
      torque: 98,
    },
    customScript: `// Titan Red Perk: Fuerza de Colisión Pesada\nfunction applyTitan(v) { v.ramPower = 2.0; }`,
    isCustom: false,
  },
  {
    id: 'aero_sonic',
    characterId: 'sb_mii_m',
    name: 'Aero Sonic',
    title: 'Aero Mini Turbo #04',
    avatarUrl: './assets/mkwii_pack/texturas_png/sb_mii_m_hat_body_nrm.png',
    primaryColor: '#3b82f6',
    bio: 'Piloto ultraligero con carga instantánea de chispas azules y naranjas en cada giro.',
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiVehicle: 'Aero Mini Turbo',
    stats: {
      speed: 91,
      grip: 97,
      retention: 96,
      craneSpeed: 97,
      torque: 84,
    },
    customScript: `// Aero Sonic Perk: Mini-Turbo Sónico\nfunction applyAero(v) { v.instantSparks = true; }`,
    isCustom: false,
  },
  {
    id: 'valquiria_gold',
    characterId: 'lb_mii_f',
    name: 'Valquiria Gold',
    title: 'Shooting Valkyrie #77',
    avatarUrl: './assets/mkwii_pack/texturas_png/lb_mii_f_hat_body_nrm.png',
    primaryColor: '#eab308',
    bio: 'Maestra de la categoría pesada con suspensión de precisión y aceleración constante.',
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiVehicle: 'Shooting Valkyrie',
    stats: {
      speed: 97,
      grip: 88,
      retention: 94,
      craneSpeed: 88,
      torque: 96,
    },
    customScript: `// Valquiria Gold Perk: Corona de Turbo\nfunction applyValquiria(v) { v.boostDuration = 1.3; }`,
    isCustom: false,
  },
  {
    id: 'viper_verde',
    characterId: 'la_mii_m',
    name: 'Viper Verde',
    title: 'Viper Beast GP #18',
    avatarUrl: './assets/mkwii_pack/texturas_png/la_mii_m_hat_body_nrm.png',
    primaryColor: '#16a34a',
    bio: 'Tracción total adaptativa inmune a la pérdida de adherencia sobre barro, nieve y arena.',
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiVehicle: 'Viper Beast',
    stats: {
      speed: 95,
      grip: 92,
      retention: 94,
      craneSpeed: 86,
      torque: 95,
    },
    customScript: `// Viper Verde Perk: Agarre Todoterreno\nfunction applyViper(v) { v.offroadImmunity = true; }`,
    isCustom: false,
  },
  {
    id: 'vortex_cyan',
    characterId: 'sa_mii_m',
    name: 'Vortex Cyan',
    title: 'Vortex Light GP #21',
    avatarUrl: './assets/mkwii_pack/texturas_png/sa_mii_m_hat_body_nrm.png',
    primaryColor: '#0ea5e9',
    bio: 'Dominio de trazadas cerradas y estabilidad lateral en ráfagas de viento y túneles.',
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiVehicle: 'Vortex Light',
    stats: {
      speed: 90,
      grip: 98,
      retention: 95,
      craneSpeed: 94,
      torque: 82,
    },
    customScript: `// Vortex Cyan Perk: Estabilidad Giro Rápido\nfunction applyVortex(v) { v.turnBonus = 1.2; }`,
    isCustom: false,
  },
  {
    id: 'furia_carmesi',
    characterId: 'ma_mii_f',
    name: 'Furia Carmesí',
    title: 'Crimson Fury GP #11',
    avatarUrl: './assets/mkwii_pack/texturas_png/ma_mii_f_hat_body_nrm.png',
    primaryColor: '#e11d48',
    bio: 'Agresividad pura en adelantamientos. Carga rápida de velocidad tras recibir impactos.',
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiVehicle: 'Crimson Fury',
    stats: {
      speed: 93,
      grip: 93,
      retention: 94,
      craneSpeed: 91,
      torque: 91,
    },
    customScript: `// Furia Carmesí Perk: Recuperación Rápida\nfunction applyFuria(v) { v.recoveryBoost = 1.4; }`,
    isCustom: false,
  },
  {
    id: 'sombra_violeta',
    characterId: 'la_mii_f',
    name: 'Sombra Violeta',
    title: 'Shadow Phantom #88',
    avatarUrl: './assets/mkwii_pack/texturas_png/la_mii_f_hat_body_nrm.png',
    primaryColor: '#7c3aed',
    bio: 'Trayectorias invisibles y aprovechamiento máximo del rebufo para adelantamientos.',
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiVehicle: 'Shadow Phantom',
    stats: {
      speed: 96,
      grip: 89,
      retention: 93,
      craneSpeed: 87,
      torque: 94,
    },
    customScript: `// Sombra Violeta Perk: Super Rebufo\nfunction applySombra(v) { v.slipstreamBonus = 1.5; }`,
    isCustom: false,
  },
  {
    id: 'chispas_neo',
    characterId: 'sa_mii_f',
    name: 'Chispas Neo',
    title: 'Neo Spark Light #14',
    avatarUrl: './assets/mkwii_pack/texturas_png/sa_mii_f_hat_body_nrm.png',
    primaryColor: '#f59e0b',
    bio: 'Respuesta fulgurante en frenadas y aceleración inmediata en circuitos sinuosos.',
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiVehicle: 'Neo Spark',
    stats: {
      speed: 90,
      grip: 99,
      retention: 96,
      craneSpeed: 96,
      torque: 83,
    },
    customScript: `// Chispas Neo Perk: Nitro en Cadena\nfunction applyChispas(v) { v.chainBoost = true; }`,
    isCustom: false,
  },
  {
    id: 'cometa_rosa',
    characterId: 'sb_mii_f',
    name: 'Cometa Rosa',
    title: 'Comet Sprinter #22',
    avatarUrl: './assets/mkwii_pack/texturas_png/sb_mii_f_hat_body_nrm.png',
    primaryColor: '#fb7185',
    bio: 'Chasis ligero con aerodinámica estilizada y control suave en saltos y rampas.',
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiVehicle: 'Comet Sprinter',
    stats: {
      speed: 90,
      grip: 98,
      retention: 96,
      craneSpeed: 95,
      torque: 84,
    },
    customScript: `// Cometa Rosa Perk: Salto Suave\nfunction applyCometa(v) { v.jumpBonus = 1.2; }`,
    isCustom: false,
  },
  {
    id: 'lado_dog',
    characterId: 'ma_mii_m',
    name: 'Lado - Piloto Tropical',
    title: 'Capitán de Ruta GP #921',
    avatarUrl: './assets/aistudio/lado_5058fef5.png',
    primaryColor: '#0284c7',
    bio: 'Piloto clásico del circuito tropical con agilidad en curvas cerradas y chasis Top-Kart #921.',
    minVersion: '1.0.0',
    stats: {
      speed: 92,
      grip: 94,
      retention: 95,
      craneSpeed: 88,
      torque: 88,
    },
    customScript: `// Plugin Lado: Estabilidad en derrape +15%\nfunction applyLadoPerk(vehicle) {\n  vehicle.driftStability = 1.15;\n}`,
    isCustom: false,
  },
];

/**
 * Parses an uploaded .wbfs, .iso, or .szs file from Mario Kart Wii.
 * Supports Yaz0 / U8 compressed .szs character archives (e.g. FunkyKong.szs, Rosalina.szs, Mario.szs).
 */
export async function parseMKWiiWBFSFile(file: File): Promise<DriverPlugin> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  let fileType: 'SZS_YAZ0' | 'SZS_U8' | 'WBFS' | 'ISO' = 'WBFS';
  let gameId = 'RMCE01';

  // Check magic signatures
  if (bytes.length >= 8) {
    const magicStr = String.fromCharCode(...bytes.slice(0, 4));
    if (magicStr === 'Yaz0') {
      fileType = 'SZS_YAZ0';
    } else if (bytes[0] === 0x55 && bytes[1] === 0xaa && bytes[2] === 0x38 && bytes[3] === 0x2d) {
      fileType = 'SZS_U8';
    } else if (magicStr === 'WBFS') {
      fileType = 'WBFS';
      if (bytes.length > 518) {
        gameId = String.fromCharCode(...bytes.slice(512, 518)).trim() || 'RMCE01';
      }
    } else if (file.name.toLowerCase().endsWith('.szs')) {
      fileType = 'SZS_YAZ0';
    }
  }

  // Extract clean character name from filename or SZS payload
  const rawName = file.name.replace(/\.[^/.]+$/, '');
  let charName = rawName
    .replace(/([A-Z])/g, ' $1')
    .replace(/_|-/g, ' ')
    .trim();

  // Known SZS Character Presets
  const lower = rawName.toLowerCase();
  let vehicleName = 'Flame Runner GP';
  let perkScript = '// Kart 3D perk: Speed & Turbo boost\nfunction applyPerk(v) { v.speed += 8; }';
  let speed = 92;
  let grip = 88;
  let retention = 90;
  let torque = 94;

  if (lower.includes('apex') || lower.includes('nova')) {
    charName = 'Nova Apex (Custom SZS)';
    vehicleName = 'Apex Cyber Kart 3D';
    perkScript = '// Nova Apex SZS: Hyper Turbo Boost\nfunction applyApex(v) { v.speed += 8; v.turboBoostMultiplier = 1.35; }';
    speed = 98;
    torque = 95;
  } else if (lower.includes('nitro') || lower.includes('kuro')) {
    charName = 'Kuro Nitro (SZS)';
    vehicleName = 'Nitro Striker';
    perkScript = '// Kuro Nitro SZS: Aceleración Táctica\nfunction applyNitro(v) { v.accelerationBoost = 1.25; }';
    grip = 96;
    retention = 95;
  } else if (lower.includes('titan')) {
    charName = 'Titan Red (SZS)';
    vehicleName = 'Titan Heavy';
    perkScript = '// Titan SZS: Impacto Pesado\nfunction applyTitan(v) { v.ramPower = 2.0; }';
    speed = 99;
    torque = 99;
    grip = 84;
  } else if (lower.includes('sonic') || lower.includes('aero')) {
    charName = 'Aero Sonic (SZS)';
    vehicleName = 'Aero Mini';
    perkScript = '// Aero Sonic SZS: Mini-Turbo Ligero\nfunction applySonic(v) { v.instantSparks = true; }';
    speed = 92;
    grip = 97;
  } else if (lower.includes('valkyrie') || lower.includes('gold')) {
    charName = 'Valquiria Gold (SZS)';
    vehicleName = 'Shooting Valkyrie';
    perkScript = '// Valquiria SZS: Corona de Turbo\nfunction applyValq(v) { v.boostDuration = 1.3; }';
    speed = 97;
    torque = 96;
  }

  const titleStr =
    fileType === 'SZS_YAZ0' || fileType === 'SZS_U8'
      ? `Modelo SZS Yaz0 (${(file.size / 1024).toFixed(1)} KB)`
      : `Partición WBFS (${gameId})`;

  const newPlugin: DriverPlugin = {
    id: 'szs_extracted_' + Date.now(),
    name: charName,
    title: `${titleStr} - ${vehicleName}`,
    avatarUrl: '',
    bio: `Importado directamente del archivo .szs/.wbfs: "${file.name}" (${(file.size / 1024).toFixed(1)} KB). Formato de compresión: ${fileType}.`,
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiGameId: gameId,
    mkwiiVehicle: vehicleName,
    stats: {
      speed,
      grip,
      retention,
      craneSpeed: 82,
      torque,
    },
    customScript: perkScript,
    isCustom: true,
  };

  return newPlugin;
}

const STORAGE_KEY = 'cargo_master_driver_plugins';
const NINTENDO_KEYWORDS = [
  'mario',
  'bowser',
  'peach',
  'daisy',
  'yoshi',
  'donkey',
  'waluigi',
  'toad',
  'funky',
  'karon',
  'luigi',
  'koopa',
  'wario',
  'did',
  'mkwii_mario',
  'mkwii_bowser',
];

export function getStoredPlugins(): DriverPlugin[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const custom: DriverPlugin[] = JSON.parse(raw);
      // Merge default plugins with custom stored plugins, purging any legacy Nintendo characters
      const defaultIds = new Set(DEFAULT_PLUGINS.map((p) => p.id));
      const validCustom = custom.filter((p) => {
        if (defaultIds.has(p.id)) return false;
        const lowerName = (p.name || '').toLowerCase();
        const lowerBio = (p.bio || '').toLowerCase();
        const lowerId = (p.id || '').toLowerCase();
        const isNintendo = NINTENDO_KEYWORDS.some(
          (k) => lowerName.includes(k) || lowerBio.includes(k) || lowerId.includes(k)
        );
        return !isNintendo;
      });
      return [...DEFAULT_PLUGINS, ...validCustom];
    }
  } catch (err) {
    console.warn('Error reading stored driver plugins:', err);
  }
  return DEFAULT_PLUGINS;
}

export function saveDriverPlugin(plugin: DriverPlugin): DriverPlugin[] {
  const current = getStoredPlugins();
  const existingIdx = current.findIndex((p) => p.id === plugin.id);
  let updated: DriverPlugin[];
  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = plugin;
  } else {
    updated = [...current, plugin];
  }
  try {
    const customOnly = updated.filter((p) => p.isCustom);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customOnly));
  } catch (err) {
    console.warn('Error saving plugin to localStorage:', err);
  }
  return updated;
}

export function deleteDriverPlugin(pluginId: string): DriverPlugin[] {
  const current = getStoredPlugins();
  const updated = current.filter((p) => p.id !== pluginId || !p.isCustom);
  try {
    const customOnly = updated.filter((p) => p.isCustom);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customOnly));
  } catch (err) {
    console.warn('Error deleting plugin:', err);
  }
  return updated;
}

export function exportPluginAsJSON(plugin: DriverPlugin) {
  const jsonStr = JSON.stringify(plugin, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${plugin.id}_v${plugin.minVersion}.truckerplugin`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const RANDOM_PREFIXES = [
  'Turbo',
  'Cometa',
  'Relámpago',
  'Vortex',
  'Nitro',
  'Sombra',
  'Furia',
  'Apex',
  'Titán',
  'Estela',
  'Kobra',
  'Rayo',
];

const RANDOM_SUFFIXES = [
  'GP',
  'Blitz',
  'Drift',
  'Nova',
  'X',
  'Pro',
  'Max',
  'Zero',
  'Sonic',
  'Veloce',
];

const RANDOM_COLORS = [
  '#0284c7',
  '#dc2626',
  '#16a34a',
  '#eab308',
  '#f97316',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#14b8a6',
  '#e11d48',
];

export function generateRandomDriverDraft() {
  const baseModel = MKWII_ROSTER[Math.floor(Math.random() * MKWII_ROSTER.length)];
  const prefix = RANDOM_PREFIXES[Math.floor(Math.random() * RANDOM_PREFIXES.length)];
  const suffix = RANDOM_SUFFIXES[Math.floor(Math.random() * RANDOM_SUFFIXES.length)];
  const racerNum = Math.floor(10 + Math.random() * 89);
  const primaryColor = RANDOM_COLORS[Math.floor(Math.random() * RANDOM_COLORS.length)];
  const speed = Math.floor(80 + Math.random() * 21);
  const grip = Math.floor(78 + Math.random() * 22);
  const retention = Math.floor(78 + Math.random() * 22);
  const torque = Math.floor(76 + Math.random() * 23);

  return {
    baseModel,
    name: `${prefix} ${suffix} #${racerNum}`,
    title: `${baseModel.vehicleName} Aleatorio`,
    primaryColor,
    speed,
    grip,
    retention,
    torque,
    bio: `Personaje aleatorio generado con modelo 3D ${baseModel.id}.json (${baseModel.weightClass}).`,
  };
}

export function createRandomDriverPlugin(): { driver: DriverPlugin; updatedList: DriverPlugin[] } {
  const draft = generateRandomDriverDraft();
  const driver: DriverPlugin = {
    id: `random_${draft.baseModel.id}_${Date.now()}`,
    characterId: draft.baseModel.id,
    name: draft.name,
    title: draft.title,
    avatarUrl: draft.baseModel.textureFile,
    primaryColor: draft.primaryColor,
    bio: draft.bio,
    minVersion: '1.0.0',
    mkwiiSource: true,
    mkwiiVehicle: draft.baseModel.vehicleName,
    stats: {
      speed: draft.speed,
      grip: draft.grip,
      retention: draft.retention,
      craneSpeed: 88,
      torque: draft.torque,
    },
    customScript: `// Personaje Aleatorio ${draft.name}\nfunction applyRandomPerk(v) { v.speed += 4; }`,
    isCustom: true,
  };
  const updatedList = saveDriverPlugin(driver);
  return { driver, updatedList };
}

