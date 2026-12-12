/**
 * Cargo Kart Master 3D - Mario Kart Style Items & Power-ups Catalog
 */

import { KartItem, KartItemType } from './types';

export const KART_ITEMS: Record<KartItemType, KartItem> = {
  banana: {
    type: 'banana',
    name: 'Cáscara de Plátano',
    icon: '🍌',
    description: 'Suéltala detrás para hacer derrapar y frenar al rival que la pise.',
  },
  red_shell: {
    type: 'red_shell',
    name: 'Caparazón Rojo',
    icon: '🔴',
    description: 'Lanza un proyectil teledirigido directo al rival que va delante.',
  },
  mushroom: {
    type: 'mushroom',
    name: 'Champiñón Turbo',
    icon: '🍄',
    description: 'Aceleración turbo instantánea para rebasar en recta o curvas.',
  },
  star: {
    type: 'star',
    name: 'Estrella Super Star',
    icon: '⭐',
    description: 'Invencibilidad, velocidad máxima y derriba a cualquier rival al contacto.',
  },
  lightning: {
    type: 'lightning',
    name: 'Rayo Electromagnético',
    icon: '⚡',
    description: 'Encoge y frena a todos los rivales de la pista durante 5 segundos.',
  },
  tnt_bomb: {
    type: 'tnt_bomb',
    name: 'Bomba Bob-omb',
    icon: '💣',
    description: 'Explosión masiva de área que hace trompear y frena a los rivales cercanos.',
  },
  fake_box: {
    type: 'fake_box',
    name: 'Caja de Colores ¿',
    icon: '🟥',
    imageUrl: './assets/aistudio/image_8efb3770.png',
    description: 'Caja trampa multicolor con ¿ invertido. Suéltala en la pista para hacer trompear a los rivales.',
  },
};

export function getRandomKartItem(): KartItem {
  const keys: KartItemType[] = ['banana', 'red_shell', 'mushroom', 'star', 'lightning', 'tnt_bomb', 'fake_box'];
  const pick = keys[Math.floor(Math.random() * keys.length)];
  return KART_ITEMS[pick];
}
