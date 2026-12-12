/**
 * Mario Kart Wii TPL (Texture Palette Library) Portrait System
 * Manages 64x64 (Menu / Character Select) and 32x32 (Minimap / Standings / Results)
 * character icons indexed by internal CHARACTER-ID, rendered from real 3D RiiStudio
 * JSON+BIN character heads or replaced via BrawlCrate-style Texture0 PNG imports.
 */

import * as THREE from 'three';
import { buildRiiStudioCharacterMesh, getRiiModelById, MKWII_ROSTER } from './RiiStudioLoader';

export type TPLSize = 64 | 32;
export type TPLColorFormat = 'RGB5A3' | 'CMPR';

export interface TPLOverrideEntry {
  characterId: string;
  tpl64?: string;
  tpl32?: string;
  format: TPLColorFormat;
  updatedAt: number;
}

export interface TPLArchiveMapping {
  characterId: string;
  internalCode: string;
  tpl64Path: string;
  tpl32Path: string;
  szsContainers: string[];
  format: TPLColorFormat;
}

const STORAGE_KEY = 'mkwii_tpl_overrides_v1';

// In-memory rendered 3D TPL caches
const rendered64Cache = new Map<string, string>();
const rendered32Cache = new Map<string, string>();
const fallbackCache = new Map<string, string>();
const pendingRenderIds = new Set<string>();
const renderQueue: string[] = [];
let isProcessingQueue = false;

const listeners = new Set<() => void>();

export function subscribeTPLUpdates(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notifyListeners() {
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore listener errors
    }
  });
}

export function getTPLOverrides(): Record<string, TPLOverrideEntry> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveTPLOverrides(map: Record<string, TPLOverrideEntry>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch (err) {
    console.warn('Could not persist TPL overrides:', err);
  }
}

export function getTPLArchiveMapping(characterId: string): TPLArchiveMapping {
  const cleanId = characterId.replace(/[^a-z0-9_]/gi, '_').toLowerCase();
  return {
    characterId,
    internalCode: cleanId,
    tpl64Path: `control/timg/st_${cleanId}_64x64.tpl (Texture0)`,
    tpl32Path: `control/timg/tt_${cleanId}_32x32.tpl (Texture0)`,
    szsContainers: ['MenuSingle.szs', 'MenuMulti.szs', 'Race.szs', 'Award.szs', 'Globe.szs'],
    format: getTPLOverrides()[characterId]?.format || 'RGB5A3',
  };
}

/**
 * Generates an instant clean 64x64 or 32x32 canvas emblem while the 3D RiiStudio headshot renders.
 */
function getFallbackEmblem(characterId: string, size: TPLSize): string {
  const key = `${characterId}_${size}`;
  if (fallbackCache.has(key)) return fallbackCache.get(key)!;

  const info = getRiiModelById(characterId);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, info.primaryColor);
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = size === 64 ? 3 : 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${size === 64 ? 22 : 12}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const initials = info.name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
    ctx.fillText(initials, size / 2, size / 2 + 1);
  }

  const url = canvas.toDataURL('image/png');
  fallbackCache.set(key, url);
  return url;
}

// Single shared offscreen WebGL renderer for crisp 3D-to-TPL baking
let offscreenRenderer: THREE.WebGLRenderer | null = null;
let offscreenScene: THREE.Scene | null = null;
let offscreenCamera: THREE.PerspectiveCamera | null = null;

function ensureOffscreenStudio() {
  if (offscreenRenderer) return;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;

  offscreenRenderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  offscreenRenderer.setSize(128, 128, false);
  offscreenRenderer.outputColorSpace = THREE.SRGBColorSpace;

  offscreenScene = new THREE.Scene();

  const hemi = new THREE.HemisphereLight(0xffffff, 0x334155, 1.5);
  offscreenScene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff7ed, 2.2);
  key.position.set(2.5, 3.5, 4);
  offscreenScene.add(key);
  const rim = new THREE.DirectionalLight(0x38bdf8, 1.1);
  rim.position.set(-3, 2, -2);
  offscreenScene.add(rim);

  offscreenCamera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
}

function downsampleAndFrameTPL(
  sourceCanvas: HTMLCanvasElement,
  size: TPLSize,
  _accentColor: string
): string {
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d');
  if (!ctx) return '';

  // Keep authentic transparent RGB5A3 PNG background (no opaque box baked over alpha)
  ctx.clearRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sourceCanvas, 0, 0, size, size);

  return out.toDataURL('image/png');
}

async function processRenderQueue() {
  if (isProcessingQueue) return;
  isProcessingQueue = true;

  try {
    ensureOffscreenStudio();
    while (renderQueue.length > 0) {
      const charId = renderQueue.shift()!;
      if (rendered64Cache.has(charId) && rendered32Cache.has(charId)) {
        pendingRenderIds.delete(charId);
        continue;
      }

      try {
        const info = getRiiModelById(charId);
        const charGroup = await buildRiiStudioCharacterMesh(info.id, {
          pose: 'stand',
          useHubertShader: true,
          targetHeight: 1.65,
          isLado: info.id === 'lado_dog' || info.name.toLowerCase().includes('lado'),
        });

        // Slight 3/4 arcade portrait angle facing camera
        charGroup.rotation.y = 0.28;

        // Frame head + upper shoulders tightly in the 128x128 viewport
        const box = new THREE.Box3().setFromObject(charGroup);
        const maxY = box.max.y;
        const height = box.max.y - box.min.y;
        const targetY = maxY - height * 0.16;

        offscreenScene!.add(charGroup);
        offscreenCamera!.position.set(0.06, targetY, 1.82);
        offscreenCamera!.lookAt(0, targetY, 0);
        offscreenRenderer!.render(offscreenScene!, offscreenCamera!);

        const glCanvas = offscreenRenderer!.domElement;
        const png64 = downsampleAndFrameTPL(glCanvas, 64, info.primaryColor);
        const png32 = downsampleAndFrameTPL(glCanvas, 32, info.primaryColor);

        rendered64Cache.set(charId, png64);
        rendered32Cache.set(charId, png32);

        offscreenScene!.remove(charGroup);
        charGroup.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            (obj as THREE.Mesh).geometry.dispose();
          }
        });

        notifyListeners();
      } catch (err) {
        console.warn(`TPL 3D headshot render skipped for ${charId}:`, err);
      } finally {
        pendingRenderIds.delete(charId);
      }

      // Yield briefly to keep UI responsive
      await new Promise((r) => setTimeout(r, 12));
    }
  } finally {
    isProcessingQueue = false;
  }
}

export function queueTPLRender(characterId: string) {
  const defaultId = MKWII_ROSTER[0]?.id || 'mb_mii_m';
  const safeId = MKWII_ROSTER.some((m) => m.id === characterId) ? characterId : defaultId;
  if (rendered64Cache.has(safeId) && rendered32Cache.has(safeId)) return;
  if (pendingRenderIds.has(safeId)) return;
  pendingRenderIds.add(safeId);
  renderQueue.push(safeId);
  void processRenderQueue();
}

export function prewarmRosterTPLs(ids?: string[]) {
  const list = ids || MKWII_ROSTER.slice(0, 16).map((m) => m.id);
  list.forEach((id) => queueTPLRender(id));
}

/**
 * Returns the 64x64 or 32x32 TPL portrait URL for a given MKWii CHARACTER-ID.
 * Checks user BrawlCrate-style Texture0 overrides first, then cached 3D RiiStudio render,
 * and queues background 3D baking if not yet cached.
 */
export function getTPLIconUrl(characterId: string, size: TPLSize = 64): string {
  const defaultId = MKWII_ROSTER[0]?.id || 'mb_mii_m';
  const safeId = characterId || defaultId;
  const overrides = getTPLOverrides();
  const ov = overrides[safeId];
  if (size === 64 && ov?.tpl64) return ov.tpl64;
  if (size === 32 && ov?.tpl32) return ov.tpl32;

  const cache = size === 64 ? rendered64Cache : rendered32Cache;
  if (cache.has(safeId)) {
    return cache.get(safeId)!;
  }

  queueTPLRender(safeId);
  return getFallbackEmblem(safeId, size);
}

export function hasCustomTPLOverride(characterId: string): boolean {
  const ov = getTPLOverrides()[characterId];
  return Boolean(ov && (ov.tpl64 || ov.tpl32));
}

/**
 * Resizes an uploaded PNG / Image onto an exact 64x64 or 32x32 TPL canvas (Texture0).
 */
export async function encodeImageToTPLDataUrl(
  file: File,
  targetSize: TPLSize,
  format: TPLColorFormat = 'RGB5A3'
): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read PNG file'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image file'));
    el.src = dataUrl;
  });

  // Preserve original PNG intact if it is already RGB5A3 and matches 64x64 or 32x32
  if (
    format === 'RGB5A3' &&
    file.type === 'image/png' &&
    img.width === targetSize &&
    img.height === targetSize
  ) {
    return dataUrl;
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;

  ctx.clearRect(0, 0, targetSize, targetSize);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetSize, targetSize);

  // If CMPR mode selected, quantize alpha to 1-bit transparency (authentic DXT1/CMPR behavior)
  if (format === 'CMPR') {
    const imgData = ctx.getImageData(0, 0, targetSize, targetSize);
    const d = imgData.data;
    for (let i = 3; i < d.length; i += 4) {
      d[i] = d[i] >= 128 ? 255 : 0;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return canvas.toDataURL('image/png');
}

export async function replaceTPLTexture0(
  characterId: string,
  file: File,
  sizeMode: 'both' | 64 | 32,
  format: TPLColorFormat = 'RGB5A3'
): Promise<void> {
  const overrides = getTPLOverrides();
  const existing = overrides[characterId] || {
    characterId,
    format,
    updatedAt: Date.now(),
  };

  if (sizeMode === 'both' || sizeMode === 64) {
    existing.tpl64 = await encodeImageToTPLDataUrl(file, 64, format);
  }
  if (sizeMode === 'both' || sizeMode === 32) {
    existing.tpl32 = await encodeImageToTPLDataUrl(file, 32, format);
  }
  existing.format = format;
  existing.updatedAt = Date.now();

  overrides[characterId] = existing;
  saveTPLOverrides(overrides);
  notifyListeners();
}

export function saveDirectTPLDataUrls(
  characterId: string,
  tpl64?: string,
  tpl32?: string,
  format: TPLColorFormat = 'RGB5A3'
) {
  const overrides = getTPLOverrides();
  overrides[characterId] = {
    characterId,
    tpl64: tpl64 || overrides[characterId]?.tpl64,
    tpl32: tpl32 || overrides[characterId]?.tpl32,
    format,
    updatedAt: Date.now(),
  };
  saveTPLOverrides(overrides);
  notifyListeners();
}

export function resetTPLOverride(characterId: string) {
  const overrides = getTPLOverrides();
  delete overrides[characterId];
  saveTPLOverrides(overrides);
  notifyListeners();
}

export function downloadTPLPng(characterId: string, size: TPLSize) {
  const url = getTPLIconUrl(characterId, size);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${size === 64 ? 'st' : 'tt'}_${characterId}_${size}x${size}_Texture0.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
