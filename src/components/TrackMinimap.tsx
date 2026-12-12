/**
 * Kart 3D GP - Closed-Loop Circuit Minimap Renderer
 * Generates accurate 2D top-down closed circuit outlines matching CargoGame3D.ts
 * (where Start and Finish share the exact same line across 3 laps).
 */

import React, { useMemo } from 'react';
import { EngineCC, LevelConfig, RaceStandingEntry } from '../game/types';
import { buildClosedTrackData } from '../game/trackPath';
import { TPLPortrait } from './TPLPortrait';

interface TrackMinimapProps {
  level: LevelConfig;
  engineCC?: EngineCC;
  standings?: RaceStandingEntry[];
  playerCharacterId?: string;
  playerProgressPct?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

interface Point2D {
  x: number;
  y: number;
}

function computeClosedMinimapPoints(level: LevelConfig, isMirror: boolean): Point2D[] {
  const track = buildClosedTrackData(level, isMirror, 96);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  track.points.forEach((p) => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  });

  const spanX = Math.max(10, maxX - minX);
  const spanZ = Math.max(10, maxZ - minZ);
  const uniformScale = Math.min(72 / spanX, 92 / spanZ);
  const offsetX = (100 - spanX * uniformScale) / 2;
  const offsetY = (120 - spanZ * uniformScale) / 2;

  return track.points.map((p) => ({
    // Flip X into screen space (Three.js +X points left when facing +Z)
    x: 100 - (offsetX + (p.x - minX) * uniformScale),
    y: 120 - (offsetY + (p.z - minZ) * uniformScale),
  }));
}

export const TrackMinimap: React.FC<TrackMinimapProps> = ({
  level,
  engineCC = '150cc',
  standings = [],
  playerCharacterId = 'mb_mii_m',
  playerProgressPct = 0,
  size = 'md',
  className = '',
}) => {
  const isMirror = engineCC === 'Mirror';

  const points = useMemo(() => computeClosedMinimapPoints(level, isMirror), [level, isMirror]);

  const pathD = useMemo(() => {
    if (points.length === 0) return '';
    return (
      points
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
        .join(' ') + ' Z'
    );
  }, [points]);

  const getPointAtLapPct = (pct: number): Point2D => {
    const wrapped = (((pct % 100) + 100) % 100) / 100;
    const exactIdx = wrapped * points.length;
    const i0 = Math.floor(exactIdx) % points.length;
    const i1 = (i0 + 1) % points.length;
    const frac = exactIdx - Math.floor(exactIdx);
    const p0 = points[i0] || { x: 50, y: 60 };
    const p1 = points[i1] || p0;
    return {
      x: p0.x + (p1.x - p0.x) * frac,
      y: p0.y + (p1.y - p0.y) * frac,
    };
  };

  const sizeClass =
    size === 'sm' ? 'w-11 h-12' : size === 'lg' ? 'w-28 h-32' : 'w-20 h-24';

  const startFinishPt = points[0] || { x: 50, y: 60 };
  const playerStanding = standings.find((s) => s.isPlayer);
  const playerLapPct =
    playerStanding?.lapProgressPct !== undefined
      ? playerStanding.lapProgressPct
      : (playerProgressPct * 3) % 100;
  const playerMarker = getPointAtLapPct(playerLapPct);

  return (
    <div
      className={`relative rounded-xl overflow-hidden flex items-center justify-center ${sizeClass} ${className}`}
    >
      <svg
        viewBox="0 0 100 120"
        className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
        aria-label={`Mapa circuito de ${level.name}`}
      >
        {/* Outer Black Track Border */}
        <path
          d={pathD}
          fill="none"
          stroke="#0f172a"
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Inner White/Silver Closed-Loop Road */}
        <path
          d={pathD}
          fill="none"
          stroke={level.terrainType === 'mall' ? '#fef3c7' : '#e2e8f0'}
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Center Accent Line */}
        <path
          d={pathD}
          fill="none"
          stroke={level.colorTheme.accent}
          strokeWidth="1.6"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />

        {/* Combined Start / Finish Line (Donde inicia termina) */}
        <rect
          x={startFinishPt.x - 6}
          y={startFinishPt.y - 2.5}
          width="12"
          height="5"
          rx="1.2"
          fill="#facc15"
          stroke="#0f172a"
          strokeWidth="1.2"
        />

        {/* AI Rival Dots */}
        {standings
          .filter((r) => !r.isPlayer)
          .map((rival) => {
            const pct =
              rival.lapProgressPct !== undefined
                ? rival.lapProgressPct
                : (rival.progressPct * 3) % 100;
            const pt = getPointAtLapPct(pct);
            return (
              <circle
                key={rival.id}
                cx={pt.x}
                cy={pt.y}
                r="3.0"
                fill={rival.color || '#38bdf8'}
                stroke="#0f172a"
                strokeWidth="1.1"
              />
            );
          })}
      </svg>

      {/* Player TPL Portrait Marker on Loop */}
      {(standings.length > 0 || playerProgressPct > 0) && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10"
          style={{
            left: `${playerMarker.x}%`,
            top: `${(playerMarker.y / 120) * 100}%`,
          }}
        >
          <TPLPortrait
            characterId={playerCharacterId}
            size={32}
            alt="Tú"
            className="w-5 h-5 rounded-full border-2 border-amber-300 shadow-[0_0_6px_rgba(250,204,21,0.9)] bg-slate-900"
          />
        </div>
      )}
    </div>
  );
};
