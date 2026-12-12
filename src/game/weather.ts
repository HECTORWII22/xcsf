/**
 * Cargo Master 3D - Dynamic Weather Database & Physics Modifiers
 */

import { WeatherState, WeatherType } from './types';

export const WEATHER_PRESETS: Record<WeatherType, WeatherState> = {
  sunny: {
    type: 'sunny',
    name: 'Soleado Despejado',
    icon: '☀️',
    gripMultiplier: 1.0,
    windForce: 0,
    visibility: 1.0,
    rainIntensity: 0,
    snowIntensity: 0,
    dustIntensity: 0,
    temperatureC: 28,
  },
  rain: {
    type: 'rain',
    name: 'Lluvia Torrencial',
    icon: '🌧️',
    gripMultiplier: 0.58, // -42% grip
    windForce: 0.25,      // Mild wind sway
    visibility: 0.7,
    rainIntensity: 1.0,
    snowIntensity: 0,
    dustIntensity: 0,
    temperatureC: 14,
  },
  sandstorm: {
    type: 'sandstorm',
    name: 'Tormenta de Arena & Viento',
    icon: '🌪️',
    gripMultiplier: 0.75, // -25% grip
    windForce: 0.70,      // Strong lateral wind force!
    visibility: 0.45,
    rainIntensity: 0,
    snowIntensity: 0,
    dustIntensity: 1.0,
    temperatureC: 38,
  },
  snow: {
    type: 'snow',
    name: 'Ventisca de Nieve & Hielo',
    icon: '❄️',
    gripMultiplier: 0.42, // Extreme ice drift -58% grip!
    windForce: 0.40,
    visibility: 0.4,
    rainIntensity: 0,
    snowIntensity: 1.0,
    dustIntensity: 0,
    temperatureC: -6,
  },
};

export function getRandomWeather(): WeatherState {
  const keys: WeatherType[] = ['sunny', 'rain', 'sandstorm', 'snow'];
  const pick = keys[Math.floor(Math.random() * keys.length)];
  return WEATHER_PRESETS[pick];
}
