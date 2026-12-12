/**
 * Cargo Master 3D - Levels, Vehicles, and Cargo Database
 */

import { LevelConfig, TruckConfig } from './types';

export const TRUCKS: TruckConfig[] = [
  {
    id: 'kart_top_racing_921',
    name: 'Go-Kart Top Racing #921',
    type: 'go_kart',
    color: '#0284c7',
    enginePower: 110,
    suspensionStiffness: 95,
    minVersion: '1.0.0',
  },
  {
    id: 'kart_wild_wing',
    name: 'Kart Wild Wing GP',
    type: 'go_kart',
    color: '#f59e0b',
    enginePower: 115,
    suspensionStiffness: 92,
    minVersion: '1.0.0',
  },
  {
    id: 'kart_standard_red',
    name: 'Kart Estándar Red Super',
    type: 'go_kart',
    color: '#dc2626',
    enginePower: 105,
    suspensionStiffness: 88,
    minVersion: '1.0.0',
  },
  {
    id: 'kart_flame_runner',
    name: 'Flame Runner GP (Inferno Edition)',
    type: 'go_kart',
    color: '#16a34a',
    enginePower: 122,
    suspensionStiffness: 90,
    minVersion: '1.0.0',
  },
  {
    id: 'kart_mach_bike',
    name: 'Mach Bike Turbo GP',
    type: 'go_kart',
    color: '#f97316',
    enginePower: 118,
    suspensionStiffness: 94,
    minVersion: '1.0.0',
  },
  {
    id: 'cyber_hauler',
    name: 'Cyber Kart 5.0 (Edición Futurista)',
    type: 'go_kart',
    color: '#8b5cf6',
    enginePower: 130,
    suspensionStiffness: 98,
    minVersion: '5.0.0', // Requires v5.0 or .actualizm.png
  },
];

export const LEVELS: LevelConfig[] = [
  {
    id: 'mountain_pass',
    name: 'Circuito de la Montaña GP',
    terrainType: 'mountain',
    description: 'Curvas rápidas de asfalto con saltos y almohadillas turbo. ¡Derrapa para cargar Mini-Turbo!',
    distanceMeters: 600,
    timeLimitSec: 120,
    hazardLevel: 'Easy',
    colorTheme: {
      sky: '#38bdf8',
      ground: '#15803d',
      accent: '#f59e0b',
    },
  },
  {
    id: 'muddy_river',
    name: 'Pista del Pantano Verde',
    terrainType: 'mud',
    description: 'Pista húmeda bajo lluvia intensa. Domina el derrape contra los 12 bots en curvas resbaladizas.',
    distanceMeters: 750,
    timeLimitSec: 150,
    hazardLevel: 'Medium',
    colorTheme: {
      sky: '#64748b',
      ground: '#78350f',
      accent: '#10b981',
    },
  },
  {
    id: 'desert_canyon',
    name: 'Ruinas Seco-Seco del Desierto',
    terrainType: 'desert',
    description: 'Rectas de máxima velocidad con tormentas de arena y viento lateral contra 12 rivales.',
    distanceMeters: 900,
    timeLimitSec: 180,
    hazardLevel: 'Hard',
    colorTheme: {
      sky: '#fb923c',
      ground: '#d97706',
      accent: '#ef4444',
    },
  },
  {
    id: 'city_port',
    name: 'Autopista Nocturna Grand Harbor',
    terrainType: 'city',
    description: 'Gran Premio urbano de alta velocidad con múltiples bloques ? y turbos en cadena.',
    distanceMeters: 1100,
    timeLimitSec: 210,
    hazardLevel: 'Extreme',
    colorTheme: {
      sky: '#1e1b4b',
      ground: '#334155',
      accent: '#8b5cf6',
    },
  },
  {
    id: 'centro_comercial_gp',
    name: 'Plaza Comercial Tropical GP',
    terrainType: 'mall',
    minimapUrl: './assets/aistudio/image_9f6552cc.png',
    description: 'Circuito de centro comercial con escaleras mecánicas turbo, fuente central, curvas en S y plazas dobles.',
    distanceMeters: 950,
    timeLimitSec: 185,
    hazardLevel: 'Hard',
    colorTheme: {
      sky: '#38bdf8',
      ground: '#cbd5e1',
      accent: '#f43f5e',
    },
  },
];
