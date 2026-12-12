/**
 * Closed-Loop 3D Circuit Path Generator & Spatial Projection
 * Shared between CargoGame3D (3D ribbon/colliders) and TrackMinimap (2D SVG outline).
 * Every circuit begins and ends at s = 0 (Start/Finish Line) so races run 3 full laps.
 */

import * as THREE from 'three';
import { LevelConfig } from './types';

export interface TrackSamplePoint {
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  rx: number;
  rz: number;
  yaw: number;
  s: number;
}

export interface TrackProjection {
  s: number;
  idx: number;
  point: TrackSamplePoint;
  lateralOffset: number;
  distSq: number;
}

export interface ClosedTrackData {
  points: TrackSamplePoint[];
  loopLength: number;
  sampleAtS: (s: number) => TrackSamplePoint;
  projectXZ: (x: number, z: number, hintIdx?: number) => TrackProjection;
}

const RAW_CONTROL_LOOPS: Record<LevelConfig['terrainType'], [number, number, number][]> = {
  mountain: [
    [0, 0, -28],
    [0, 0, 0],
    [0, 0.4, 46],
    [28, 4.5, 84],
    [72, 7.0, 74],
    [86, 3.2, 28],
    [60, 1.2, -6],
    [76, 4.5, -48],
    [45, 2.0, -80],
    [8, 0.4, -52],
  ],
  mud: [
    [0, 0, -26],
    [0, 0, 0],
    [0, 0, 48],
    [-25, 1.5, 86],
    [-68, 2.6, 74],
    [-86, 1.2, 26],
    [-58, -0.4, -10],
    [-74, 2.0, -56],
    [-36, 1.4, -84],
    [-6, 0, -50],
  ],
  desert: [
    [0, 0, -40],
    [0, 0, 0],
    [0, 0, 58],
    [22, 2.5, 98],
    [68, 5.0, 95],
    [96, 3.5, 44],
    [88, 1.0, -16],
    [64, 3.0, -68],
    [22, 1.5, -84],
  ],
  city: [
    [0, 0, -28],
    [0, 0, 0],
    [0, 0, 60],
    [34, 0, 94],
    [36, 2.0, 56],
    [78, 3.5, 60],
    [100, 1.5, 10],
    [76, 0, -46],
    [38, 1.0, -36],
    [32, 0, -76],
    [2, 0, -54],
  ],
  mall: [
    [0, 0, -24],
    [0, 0, 0],
    [0, 0, 52],
    [26, 4.5, 88],
    [70, 7.2, 74],
    [88, 4.0, 24],
    [60, 1.5, -18],
    [78, 2.5, -60],
    [36, 0.6, -80],
    [4, 0, -46],
  ],
};

export function getTargetLapLength(level: LevelConfig): number {
  switch (level.terrainType) {
    case 'mountain':
      return 480;
    case 'mud':
      return 520;
    case 'desert':
      return 580;
    case 'city':
      return 640;
    case 'mall':
      return 560;
    default:
      return 500;
  }
}

export function buildClosedTrackData(
  level: LevelConfig,
  isMirror: boolean,
  sampleCount: number = 240
): ClosedTrackData {
  const rawPts = RAW_CONTROL_LOOPS[level.terrainType] || RAW_CONTROL_LOOPS.mountain;
  const controlVecs = rawPts.map(([x, y, z]) => new THREE.Vector3(isMirror ? -x : x, y, z));
  const rawCurve = new THREE.CatmullRomCurve3(controlVecs, true, 'centripetal', 0.5);

  // Measure base loop perimeter and shift so point index 0 sits right at the straightaway anchor [0, 0, 0]
  const rawLen = rawCurve.getLength();
  const targetLapMeters = getTargetLapLength(level);
  const scaleXZ = targetLapMeters / Math.max(1, rawLen);

  // Find parameter u along rawCurve closest to [0, 0, 0] (the starting straightaway)
  let startU = 0;
  let bestStartDist = Infinity;
  const probeSteps = 300;
  for (let i = 0; i < probeSteps; i++) {
    const u = i / probeSteps;
    const p = rawCurve.getPointAt(u);
    const d = p.x * p.x + p.z * p.z;
    if (d < bestStartDist) {
      bestStartDist = d;
      startU = u;
    }
  }

  const originOffset = rawCurve.getPointAt(startU);
  const spaced: THREE.Vector3[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const u = (startU + i / sampleCount) % 1;
    const pt = rawCurve.getPointAt(u);
    spaced.push(
      new THREE.Vector3(
        (pt.x - originOffset.x) * scaleXZ,
        pt.y - originOffset.y,
        (pt.z - originOffset.z) * scaleXZ
      )
    );
  }

  // Compute cumulative arc length s
  const cumS: number[] = new Array(sampleCount).fill(0);
  let totalLoopLen = 0;
  for (let i = 0; i < sampleCount; i++) {
    cumS[i] = totalLoopLen;
    const curr = spaced[i];
    const next = spaced[(i + 1) % sampleCount];
    totalLoopLen += curr.distanceTo(next);
  }

  // Build sample descriptors with smooth tangent & horizontal right vector
  const points: TrackSamplePoint[] = spaced.map((curr, i) => {
    const prev = spaced[(i - 1 + sampleCount) % sampleCount];
    const next = spaced[(i + 1) % sampleCount];
    const tangent = new THREE.Vector3().subVectors(next, prev).normalize();

    // Right-hand lateral vector in XZ plane (driver's left/right: cross(up, forward) -> wait:
    // In Three.js +Z forward, +X is LEFT when facing +Z! Right is (-tz, 0, tx), Left is (tz, 0, -tx).
    // Let's keep rx, rz consistent so lateralOffset > 0 is +rx, +rz).
    const horizLen = Math.hypot(tangent.x, tangent.z) || 1;
    const htx = tangent.x / horizLen;
    const htz = tangent.z / horizLen;
    const rx = htz;
    const rz = -htx;

    return {
      x: curr.x,
      y: curr.y,
      z: curr.z,
      tx: tangent.x,
      ty: tangent.y,
      tz: tangent.z,
      rx,
      rz,
      yaw: Math.atan2(tangent.x, tangent.z),
      s: cumS[i],
    };
  });

  const sampleAtS = (rawS: number): TrackSamplePoint => {
    const s = ((rawS % totalLoopLen) + totalLoopLen) % totalLoopLen;
    const approxIdx = Math.floor((s / totalLoopLen) * sampleCount) % sampleCount;
    let i0 = approxIdx;
    // Refine i0 in case spacing varies slightly
    for (let step = 0; step < 6; step++) {
      const nextIdx = (i0 + 1) % sampleCount;
      const s0 = cumS[i0];
      const s1 = nextIdx === 0 ? totalLoopLen : cumS[nextIdx];
      if (s >= s0 && s <= s1) break;
      if (s < s0) i0 = (i0 - 1 + sampleCount) % sampleCount;
      else i0 = nextIdx;
    }

    const i1 = (i0 + 1) % sampleCount;
    const s0 = cumS[i0];
    const s1 = i1 === 0 ? totalLoopLen : cumS[i1];
    const segLen = Math.max(0.001, s1 - s0);
    const alpha = THREE.MathUtils.clamp((s - s0) / segLen, 0, 1);

    const a = points[i0];
    const b = points[i1];

    // Interpolate yaw cleanly across -PI..PI wrap
    let dyaw = b.yaw - a.yaw;
    while (dyaw > Math.PI) dyaw -= Math.PI * 2;
    while (dyaw < -Math.PI) dyaw += Math.PI * 2;

    const tx = THREE.MathUtils.lerp(a.tx, b.tx, alpha);
    const ty = THREE.MathUtils.lerp(a.ty, b.ty, alpha);
    const tz = THREE.MathUtils.lerp(a.tz, b.tz, alpha);
    const rx = THREE.MathUtils.lerp(a.rx, b.rx, alpha);
    const rz = THREE.MathUtils.lerp(a.rz, b.rz, alpha);
    const rLen = Math.hypot(rx, rz) || 1;

    return {
      x: THREE.MathUtils.lerp(a.x, b.x, alpha),
      y: THREE.MathUtils.lerp(a.y, b.y, alpha),
      z: THREE.MathUtils.lerp(a.z, b.z, alpha),
      tx,
      ty,
      tz,
      rx: rx / rLen,
      rz: rz / rLen,
      yaw: a.yaw + dyaw * alpha,
      s,
    };
  };

  const projectXZ = (x: number, z: number, hintIdx?: number): TrackProjection => {
    let bestIdx = 0;
    let bestT = 0;
    let bestDistSq = Infinity;

    const searchRange = hintIdx !== undefined ? 20 : sampleCount;
    const center = hintIdx !== undefined ? hintIdx : 0;

    const checkSegment = (idx: number) => {
      const a = points[idx];
      const b = points[(idx + 1) % sampleCount];
      const abx = b.x - a.x;
      const abz = b.z - a.z;
      const abLenSq = abx * abx + abz * abz || 1;
      const t = THREE.MathUtils.clamp(((x - a.x) * abx + (z - a.z) * abz) / abLenSq, 0, 1);
      const px = a.x + abx * t;
      const pz = a.z + abz * t;
      const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = idx;
        bestT = t;
      }
    };

    if (hintIdx !== undefined) {
      for (let offset = -searchRange; offset <= searchRange; offset++) {
        checkSegment((center + offset + sampleCount) % sampleCount);
      }
      // Fallback full scan if far from hint (e.g. spawn or teleport)
      if (bestDistSq > 180) {
        for (let i = 0; i < sampleCount; i++) {
          checkSegment(i);
        }
      }
    } else {
      for (let i = 0; i < sampleCount; i++) {
        checkSegment(i);
      }
    }

    const i0 = bestIdx;
    const i1 = (i0 + 1) % sampleCount;
    const s0 = cumS[i0];
    const s1 = i1 === 0 ? totalLoopLen : cumS[i1];
    const s = THREE.MathUtils.lerp(s0, s1, bestT) % totalLoopLen;
    const point = sampleAtS(s);
    const lateralOffset = (x - point.x) * point.rx + (z - point.z) * point.rz;

    return { s, idx: i0, point, lateralOffset, distSq: bestDistSq };
  };

  return {
    points,
    loopLength: totalLoopLen,
    sampleAtS,
    projectXZ,
  };
}
