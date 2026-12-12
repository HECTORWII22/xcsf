/**
 * Kart 3D GP - Live Circuit Minimap Renderer
 * Generates accurate 2D top-down track outlines matching CargoGame3D.ts terrain paths
 * (including Mirror mode inversion) with live moving player & rival markers.
 */

import React, { useMemo } from 'react';
import { EngineCC, LevelConfig, RaceStandingEntry } from '../game/types';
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

function computeTrackPoints(level: LevelConfig, isMirror: boolean, samples = 48): Point2D[] {
  const raw: { x: number; z: number }[] = [];

  for (let i = 0; i <= samples; i++) {
    const progress = i / samples;
    const z = progress * 100;
    const idx = progress * 100;
    let x = Math.sin(idx * 0.15) * 8 + Math.cos(idx * 0.08) * 5;

    if (level.terrainType === 'mall') {
      if (progress < 0.22) {
        x = Math.sin(progress * Math.PI * 2) * 3.5;
      } else if (progress < 0.5) {
        const p = (progress - 0.22) / 0.28;
        x = Math.sin(p * Math.PI * 1.5) * 12;
      } else if (progress < 0.8) {
        const p = (progress - 0.5) / 0.3;
        x = -Math.sin(p * Math.PI * 2) * 14;
      } else {
        const p = (progress - 0.8) / 0.2;
        x = Math.sin(p * Math.PI) * 7 * (1 - p);
      }
    }

    if (isMirror) {
      x = -x;
    }

    raw.push({ x, z });
  }

  // Normalize into SVG 100x120 viewBox (bottom = start z=0, top = finish z=100)
  let minX = Infinity;
  let maxX = -Infinity;
  raw.forEach((p) => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
  });

  const spanX = Math.max(12, maxX - minX);
  return raw.map((p) => {
    const nx = 18 + ((p.x - minX) / spanX) * 64;
    const ny = 108 - (p.z / 100) * 96;
    return { x: nx, y: ny };
  });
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

  const points = useMemo(() => computeTrackPoints(level, isMirror, 48), [level, isMirror]);

  const pathD = useMemo(() => {
    if (points.length === 0) return '';
    return points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }, [points]);

  const getPointAtPct = (pct: number): Point2D => {
    const clamped = Math.min(100, Math.max(0, pct)) / 100;
    const exactIdx = clamped * (points.length - 1);
    const i0 = Math.floor(exactIdx);
    const i1 = Math.min(points.length - 1, i0 + 1);
    const frac = exactIdx - i0;
    const p0 = points[i0] || points[0];
    const p1 = points[i1] || p0;
    return {
      x: p0.x + (p1.x - p0.x) * frac,
      y: p0.y + (p1.y - p0.y) * frac,
    };
  };

  const sizeClass =
    size === 'sm' ? 'w-11 h-12' : size === 'lg' ? 'w-28 h-32' : 'w-20 h-24';

  const startPt = points[0] || { x: 50, y: 108 };
  const finishPt = points[points.length - 1] || { x: 50, y: 12 };
  const playerMarker = getPointAtPct(
    standings.find((s) => s.isPlayer)?.progressPct ?? playerProgressPct
  );

  return (
    <div
      className={`relative rounded-xl overflow-hidden flex items-center justify-center ${sizeClass} ${className}`}
    >
      <svg
        viewBox="0 0 100 120"
        className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
        aria-label={`Mapa de ${level.name}`}
      >
        {/* Outer Black Track Border */}
        <path
          d={pathD}
          fill="none"
          stroke="#0f172a"
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Inner White/Silver Road Surface */}
        <path
          d={pathD}
          fill="none"
          stroke={level.terrainType === 'mall' ? '#fef3c7' : '#e2e8f0'}
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Center Accent Line */}
        <path
          d={pathD}
          fill="none"
          stroke={level.colorTheme.accent}
          strokeWidth="1.8"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />

        {/* Start Line */}
        <rect
          x={startPt.x - 6}
          y={startPt.y - 2}
          width="12"
          height="4"
          rx="1"
          fill="#22c55e"
          stroke="#0f172a"
          strokeWidth="1"
        />

        {/* Finish Flag Line */}
        <rect
          x={finishPt.x - 7}
          y={finishPt.y - 2.5}
          width="14"
          height="5"
          rx="1"
          fill="#facc15"
          stroke="#0f172a"
          strokeWidth="1"
        />

        {/* AI Rival Dots */}
        {standings
          .filter((r) => !r.isPlayer)
          .map((rival) => {
            const pt = getPointAtPct(rival.progressPct);
            return (
              <circle
                key={rival.id}
                cx={pt.x}
                cy={pt.y}
                r="3.2"
                fill={rival.color || '#38bdf8'}
                stroke="#0f172a"
                strokeWidth="1.2"
              />
            );
          })}
      </svg>

      {/* Player TPL Portrait Marker on Track */}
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
