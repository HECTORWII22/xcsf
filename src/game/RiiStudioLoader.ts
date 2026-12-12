/**
 * RiiStudio JSON/BIN & Mario Kart Wii 3D Model & Texture Loader
 * Supports:
 * 1. Real-time decoding of Mario Kart Wii RiiStudio models (*.json + RBUF *.bin)
 * 2. Bone hierarchy ('ZYX'), single & multi-weight skinning, TRIANGLES & TRIANGLE_STRIP
 * 3. Procedural 'stand' and 'drive' poses + Hubert Cel / Toon Shader
 * 4. High-detail 3D Kart assembly with seated 3D MKWii drivers + glTF/GLB support
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface RiiStudioModelInfo {
  id: string;
  name: string;
  character: string;
  vehicleName: string;
  jsonPath: string;
  binPath: string;
  textureFile: string;
  primaryColor: string;
  number: string;
  weightClass: 'Light' | 'Medium' | 'Heavy' | 'Mii';
  stats: {
    speed: number;
    weight: number;
    acceleration: number;
    handling: number;
    drift: number;
    miniTurbo: number;
  };
}

export const MKWII_ROSTER: RiiStudioModelInfo[] = [
  {
    id: 'mb_mii_m',
    name: 'Nova Apex (Original)',
    character: 'Nova Apex',
    vehicleName: 'Apex Cyber Kart 3D',
    jsonPath: './assets/mkwii_pack/modelos_json/mb_mii_m.json',
    binPath: './assets/mkwii_pack/modelos_json/mb_mii_m.bin',
    textureFile: './assets/mkwii_pack/texturas_png/mb_mii_m_hat_body_nrm.png',
    primaryColor: '#06b6d4',
    number: '00',
    weightClass: 'Medium',
    stats: { speed: 98, weight: 78, acceleration: 95, handling: 96, drift: 97, miniTurbo: 98 },
  },
  {
    id: 'ma_mii_m',
    name: 'Kuro Nitro',
    character: 'Kuro Nitro',
    vehicleName: 'Nitro Striker GP',
    jsonPath: './assets/mkwii_pack/modelos_json/ma_mii_m.json',
    binPath: './assets/mkwii_pack/modelos_json/ma_mii_m.bin',
    textureFile: './assets/mkwii_pack/texturas_png/ma_mii_m_hat_body_nrm.png',
    primaryColor: '#1e293b',
    number: '01',
    weightClass: 'Medium',
    stats: { speed: 94, weight: 76, acceleration: 92, handling: 92, drift: 94, miniTurbo: 93 },
  },
  {
    id: 'mb_mii_f',
    name: 'Estela Veloce',
    character: 'Estela Veloce',
    vehicleName: 'Veloce Mach GP',
    jsonPath: './assets/mkwii_pack/modelos_json/mb_mii_f.json',
    binPath: './assets/mkwii_pack/modelos_json/mb_mii_f.bin',
    textureFile: './assets/mkwii_pack/texturas_png/mb_mii_f_hat_body_nrm.png',
    primaryColor: '#ec4899',
    number: '07',
    weightClass: 'Medium',
    stats: { speed: 96, weight: 74, acceleration: 94, handling: 95, drift: 96, miniTurbo: 95 },
  },
  {
    id: 'ma_mii_f',
    name: 'Furia Carmesí',
    character: 'Furia Carmesí',
    vehicleName: 'Crimson Fury GP',
    jsonPath: './assets/mkwii_pack/modelos_json/ma_mii_f.json',
    binPath: './assets/mkwii_pack/modelos_json/ma_mii_f.bin',
    textureFile: './assets/mkwii_pack/texturas_png/ma_mii_f_hat_body_nrm.png',
    primaryColor: '#e11d48',
    number: '11',
    weightClass: 'Medium',
    stats: { speed: 93, weight: 72, acceleration: 93, handling: 93, drift: 94, miniTurbo: 93 },
  },
  {
    id: 'lb_mii_m',
    name: 'Titan Red',
    character: 'Titan Red',
    vehicleName: 'Titan Flame Heavy',
    jsonPath: './assets/mkwii_pack/modelos_json/lb_mii_m.json',
    binPath: './assets/mkwii_pack/modelos_json/lb_mii_m.bin',
    textureFile: './assets/mkwii_pack/texturas_png/lb_mii_m_hat_body_nrm.png',
    primaryColor: '#dc2626',
    number: '99',
    weightClass: 'Heavy',
    stats: { speed: 99, weight: 96, acceleration: 82, handling: 84, drift: 93, miniTurbo: 90 },
  },
  {
    id: 'lb_mii_f',
    name: 'Valquiria Gold',
    character: 'Valquiria Gold',
    vehicleName: 'Shooting Valkyrie',
    jsonPath: './assets/mkwii_pack/modelos_json/lb_mii_f.json',
    binPath: './assets/mkwii_pack/modelos_json/lb_mii_f.bin',
    textureFile: './assets/mkwii_pack/texturas_png/lb_mii_f_hat_body_nrm.png',
    primaryColor: '#eab308',
    number: '77',
    weightClass: 'Heavy',
    stats: { speed: 97, weight: 93, acceleration: 84, handling: 85, drift: 94, miniTurbo: 92 },
  },
  {
    id: 'la_mii_m',
    name: 'Viper Verde',
    character: 'Viper Verde',
    vehicleName: 'Viper Beast GP',
    jsonPath: './assets/mkwii_pack/modelos_json/la_mii_m.json',
    binPath: './assets/mkwii_pack/modelos_json/la_mii_m.bin',
    textureFile: './assets/mkwii_pack/texturas_png/la_mii_m_hat_body_nrm.png',
    primaryColor: '#16a34a',
    number: '18',
    weightClass: 'Heavy',
    stats: { speed: 95, weight: 91, acceleration: 83, handling: 86, drift: 92, miniTurbo: 89 },
  },
  {
    id: 'la_mii_f',
    name: 'Sombra Violeta',
    character: 'Sombra Violeta',
    vehicleName: 'Shadow Phantom',
    jsonPath: './assets/mkwii_pack/modelos_json/la_mii_f.json',
    binPath: './assets/mkwii_pack/modelos_json/la_mii_f.bin',
    textureFile: './assets/mkwii_pack/texturas_png/la_mii_f_hat_body_nrm.png',
    primaryColor: '#7c3aed',
    number: '88',
    weightClass: 'Heavy',
    stats: { speed: 96, weight: 89, acceleration: 85, handling: 87, drift: 93, miniTurbo: 91 },
  },
  {
    id: 'sb_mii_m',
    name: 'Aero Sonic',
    character: 'Aero Sonic',
    vehicleName: 'Aero Mini Turbo',
    jsonPath: './assets/mkwii_pack/modelos_json/sb_mii_m.json',
    binPath: './assets/mkwii_pack/modelos_json/sb_mii_m.bin',
    textureFile: './assets/mkwii_pack/texturas_png/sb_mii_m_hat_body_nrm.png',
    primaryColor: '#3b82f6',
    number: '04',
    weightClass: 'Light',
    stats: { speed: 91, weight: 62, acceleration: 96, handling: 97, drift: 96, miniTurbo: 97 },
  },
  {
    id: 'sb_mii_f',
    name: 'Cometa Rosa',
    character: 'Cometa Rosa',
    vehicleName: 'Comet Sprinter',
    jsonPath: './assets/mkwii_pack/modelos_json/sb_mii_f.json',
    binPath: './assets/mkwii_pack/modelos_json/sb_mii_f.bin',
    textureFile: './assets/mkwii_pack/texturas_png/sb_mii_f_hat_body_nrm.png',
    primaryColor: '#fb7185',
    number: '22',
    weightClass: 'Light',
    stats: { speed: 90, weight: 60, acceleration: 97, handling: 98, drift: 95, miniTurbo: 96 },
  },
  {
    id: 'sa_mii_m',
    name: 'Vortex Cyan',
    character: 'Vortex Cyan',
    vehicleName: 'Vortex Light GP',
    jsonPath: './assets/mkwii_pack/modelos_json/sa_mii_m.json',
    binPath: './assets/mkwii_pack/modelos_json/sa_mii_m.bin',
    textureFile: './assets/mkwii_pack/texturas_png/sa_mii_m_hat_body_nrm.png',
    primaryColor: '#0ea5e9',
    number: '21',
    weightClass: 'Light',
    stats: { speed: 89, weight: 58, acceleration: 97, handling: 98, drift: 94, miniTurbo: 97 },
  },
  {
    id: 'sa_mii_f',
    name: 'Chispas Neo',
    character: 'Chispas Neo',
    vehicleName: 'Neo Spark Light',
    jsonPath: './assets/mkwii_pack/modelos_json/sa_mii_f.json',
    binPath: './assets/mkwii_pack/modelos_json/sa_mii_f.bin',
    textureFile: './assets/mkwii_pack/texturas_png/sa_mii_f_hat_body_nrm.png',
    primaryColor: '#f59e0b',
    number: '14',
    weightClass: 'Light',
    stats: { speed: 90, weight: 56, acceleration: 98, handling: 99, drift: 95, miniTurbo: 98 },
  },
];

export function getRiiModelById(id?: string): RiiStudioModelInfo {
  if (!id) return MKWII_ROSTER[0];
  const direct = MKWII_ROSTER.find((m) => m.id === id);
  if (direct) return direct;
  if (id.startsWith('custom_')) {
    const rest = id.slice('custom_'.length);
    const lastIdx = rest.lastIndexOf('_');
    const baseId = lastIdx > 0 ? rest.slice(0, lastIdx) : rest;
    const baseMatch = MKWII_ROSTER.find((m) => m.id === baseId);
    if (baseMatch) return baseMatch;
  }
  return MKWII_ROSTER[0];
}

// ---------- RiiStudio RBUF + JSON Binary Parser ----------

interface RiiBone {
  name: string;
  parent: number;
  translate: [number, number, number];
  rotate: [number, number, number];
  scale: [number, number, number];
  draw_calls?: { material: number; poly: number; prio?: number }[];
}

interface RiiMaterial {
  name: string;
  cullMode?: string;
  xlu?: boolean;
  samplers?: { mTexture?: string }[];
}

interface RiiBufferRef {
  name: string;
  dataBufferId: number;
}

interface RiiMPrim {
  matrices: number[];
  num_prims: number;
  vertexDataBufferId: number;
}

interface RiiMesh {
  name: string;
  visible?: boolean;
  current_matrix: number;
  pos_buffer: string;
  nrm_buffer: string;
  uv_buffer: string[];
  mprims: RiiMPrim[];
}

interface RiiMatrix {
  weights: { bone_id: number; weight: number }[];
}

interface RiiModel {
  name: string;
  bones: RiiBone[];
  materials: RiiMaterial[];
  meshes: RiiMesh[];
  positions: RiiBufferRef[];
  normals: RiiBufferRef[];
  texcoords: RiiBufferRef[];
  matrices: RiiMatrix[];
}

interface ParsedRiiAsset {
  prefix: string;
  model: RiiModel;
  slices: DataView[];
}

const rawAssetCache = new Map<string, Promise<ParsedRiiAsset>>();
const textureCache = new Map<string, THREE.Texture>();
const textureLoader = new THREE.TextureLoader();

function parseRbufSlices(buffer: ArrayBuffer): DataView[] {
  const view = new DataView(buffer);
  const magic =
    String.fromCharCode(view.getUint8(0)) +
    String.fromCharCode(view.getUint8(1)) +
    String.fromCharCode(view.getUint8(2)) +
    String.fromCharCode(view.getUint8(3));
  if (magic !== 'RBUF') {
    throw new Error(`Invalid RBUF binary magic: ${magic}`);
  }
  const numBuffers = view.getUint32(8, false);
  const slices: DataView[] = [];
  for (let i = 0; i < numBuffers; i++) {
    const off = view.getUint32(16 + i * 8, false);
    const size = view.getUint32(16 + i * 8 + 4, false);
    slices.push(new DataView(buffer, off, size));
  }
  return slices;
}

export function loadRawRiiStudioData(characterId: string): Promise<ParsedRiiAsset> {
  const defaultId = MKWII_ROSTER[0]?.id || 'mb_mii_m';
  const safeId = MKWII_ROSTER.some((m) => m.id === characterId) ? characterId : defaultId;
  if (!rawAssetCache.has(safeId)) {
    const p = (async () => {
      const [jsonRes, binRes] = await Promise.all([
        fetch(`./assets/mkwii_pack/modelos_json/${safeId}.json`),
        fetch(`./assets/mkwii_pack/modelos_json/${safeId}.bin`),
      ]);
      if (!jsonRes.ok || !binRes.ok) {
        throw new Error(`Failed to fetch RiiStudio assets for ${safeId}`);
      }
      const [json, binBuf] = await Promise.all([jsonRes.json(), binRes.arrayBuffer()]);
      const model: RiiModel = json.models?.[0];
      if (!model) {
        throw new Error(`No model found in ${safeId}.json`);
      }
      const slices = parseRbufSlices(binBuf);
      return { prefix: safeId, model, slices };
    })();
    rawAssetCache.set(safeId, p);
  }
  return rawAssetCache.get(safeId)!;
}

function getMKWiiTexture(url: string): THREE.Texture {
  if (textureCache.has(url)) {
    return textureCache.get(url)!;
  }
  const tex = textureLoader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  textureCache.set(url, tex);
  return tex;
}

export type CharacterPoseMode = 'stand' | 'drive' | 'tpose';

function computeBoneMatrices(
  bones: RiiBone[],
  pose: CharacterPoseMode
): { bindWorld: THREE.Matrix4[]; posedWorld: THREE.Matrix4[] } {
  const bindWorld: THREE.Matrix4[] = [];
  const posedWorld: THREE.Matrix4[] = [];
  const bindQuats: THREE.Quaternion[] = [];
  const posedQuats: THREE.Quaternion[] = [];

  const deg2rad = Math.PI / 180;

  // World-space pose adjustments keyed by canonical MKWii bone name
  const driveDelta: Record<string, THREE.Quaternion> = {
    leg_l1: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -1.32),
    leg_r1: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -1.32),
    leg_l2: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 1.32),
    leg_r2: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 1.32),
    arm_l1: new THREE.Quaternion()
      .setFromAxisAngle(new THREE.Vector3(0, 1, 0), -1.05)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.45)),
    arm_r1: new THREE.Quaternion()
      .setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1.05)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.45)),
  };

  const standDelta: Record<string, THREE.Quaternion> = {
    arm_l1: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.92),
    arm_r1: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.92),
  };

  const activePose = pose === 'drive' ? driveDelta : pose === 'stand' ? standDelta : {};

  for (let i = 0; i < bones.length; i++) {
    const b = bones[i];
    const localQ = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(b.rotate[0] * deg2rad, b.rotate[1] * deg2rad, b.rotate[2] * deg2rad, 'ZYX')
    );
    const localT = new THREE.Vector3(b.translate[0], b.translate[1], b.translate[2]);
    const localS = new THREE.Vector3(b.scale[0], b.scale[1], b.scale[2]);

    // Bind world
    const localBindMat = new THREE.Matrix4().compose(localT, localQ, localS);
    if (b.parent >= 0) {
      bindWorld[i] = new THREE.Matrix4().multiplyMatrices(bindWorld[b.parent], localBindMat);
      bindQuats[i] = new THREE.Quaternion().multiplyQuaternions(bindQuats[b.parent], localQ);
    } else {
      bindWorld[i] = localBindMat;
      bindQuats[i] = localQ.clone();
    }

    // Posed world
    const parentPosedMat = b.parent >= 0 ? posedWorld[b.parent] : new THREE.Matrix4();
    const parentPosedQuat = b.parent >= 0 ? posedQuats[b.parent] : new THREE.Quaternion();
    const posedPos = localT.clone().applyMatrix4(parentPosedMat);
    let posedQ = new THREE.Quaternion().multiplyQuaternions(parentPosedQuat, localQ);
    if (activePose[b.name]) {
      posedQ = new THREE.Quaternion().multiplyQuaternions(activePose[b.name], posedQ);
    }
    posedQuats[i] = posedQ;
    posedWorld[i] = new THREE.Matrix4().compose(posedPos, posedQ, localS);
  }

  return { bindWorld, posedWorld };
}

function buildSkinMatrices(
  model: RiiModel,
  bindWorld: THREE.Matrix4[],
  posedWorld: THREE.Matrix4[]
): { posMats: THREE.Matrix4[]; nrmMats: THREE.Matrix3[] } {
  const invBind = bindWorld.map((m) => m.clone().invert());
  const posMats: THREE.Matrix4[] = [];
  const nrmMats: THREE.Matrix3[] = [];

  for (let mIdx = 0; mIdx < model.matrices.length; mIdx++) {
    const weights = model.matrices[mIdx].weights || [];
    if (weights.length === 1) {
      const bId = weights[0].bone_id;
      const mat = posedWorld[bId] ? posedWorld[bId].clone() : new THREE.Matrix4();
      posMats.push(mat);
      nrmMats.push(new THREE.Matrix3().getNormalMatrix(mat));
    } else if (weights.length > 1) {
      // Multi-weight envelope vertices are stored in bind-world coordinates
      const acc = new THREE.Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      const ae = acc.elements;
      for (const w of weights) {
        const bMat = posedWorld[w.bone_id];
        const iMat = invBind[w.bone_id];
        if (!bMat || !iMat) continue;
        const delta = new THREE.Matrix4().multiplyMatrices(bMat, iMat);
        const de = delta.elements;
        for (let j = 0; j < 16; j++) {
          ae[j] += de[j] * w.weight;
        }
      }
      posMats.push(acc);
      nrmMats.push(new THREE.Matrix3().getNormalMatrix(acc));
    } else {
      const mat = new THREE.Matrix4();
      posMats.push(mat);
      nrmMats.push(new THREE.Matrix3());
    }
  }

  return { posMats, nrmMats };
}

export interface BuildCharacterOptions {
  pose?: CharacterPoseMode;
  useHubertShader?: boolean;
  targetHeight?: number;
  tintColor?: string;
  isLado?: boolean;
}

/**
 * Loads and decodes a real 3D Mario Kart Wii character directly from RiiStudio .json + .bin + .png.
 */
export async function buildRiiStudioCharacterMesh(
  characterId: string,
  options: BuildCharacterOptions = {}
): Promise<THREE.Group> {
  const { pose = 'stand', useHubertShader = false, targetHeight = 1.65, tintColor, isLado } = options;
  const asset = await loadRawRiiStudioData(characterId);
  const { prefix, model, slices } = asset;

  const { bindWorld, posedWorld } = computeBoneMatrices(model.bones, pose);
  const { posMats, nrmMats } = buildSkinMatrices(model, bindWorld, posedWorld);

  const root = new THREE.Group();
  root.name = `rii_char_${prefix}`;

  // Collect draw calls from bones (or synthesize 1:1 if absent)
  const drawCalls: { material: number; poly: number }[] = [];
  for (const bone of model.bones) {
    if (bone.draw_calls && bone.draw_calls.length > 0) {
      for (const dc of bone.draw_calls) {
        drawCalls.push({ material: dc.material, poly: dc.poly });
      }
    }
  }
  if (drawCalls.length === 0) {
    for (let i = 0; i < model.meshes.length; i++) {
      drawCalls.push({ material: Math.min(i, model.materials.length - 1), poly: i });
    }
  }

  const tmpPos = new THREE.Vector3();
  const tmpNrm = new THREE.Vector3();

  for (const dc of drawCalls) {
    const meshDef = model.meshes[dc.poly];
    if (!meshDef || meshDef.visible === false) continue;

    const posRef = model.positions.find((p) => p.name === meshDef.pos_buffer) || model.positions[0];
    const nrmRef = model.normals.find((n) => n.name === meshDef.nrm_buffer) || model.normals[0];
    const uvName = meshDef.uv_buffer?.[0];
    const uvRef = model.texcoords.find((t) => t.name === uvName) || model.texcoords[0];

    const posView = posRef ? slices[posRef.dataBufferId] : undefined;
    const nrmView = nrmRef ? slices[nrmRef.dataBufferId] : undefined;
    const uvView = uvRef ? slices[uvRef.dataBufferId] : undefined;
    if (!posView) continue;

    const posCount = Math.floor(posView.byteLength / 12);
    const nrmCount = nrmView ? Math.floor(nrmView.byteLength / 12) : 0;
    const uvCount = uvView ? Math.floor(uvView.byteLength / 8) : 0;

    const outPositions: number[] = [];
    const outNormals: number[] = [];
    const outUVs: number[] = [];

    const pushVertex = (
      pnMtxIdx: number,
      posIdx: number,
      nrmIdx: number,
      uvIdx: number,
      mprimMatrices: number[]
    ) => {
      if (posIdx >= posCount) {
        outPositions.push(0, 0, 0);
        outNormals.push(0, 1, 0);
        outUVs.push(0, 0);
        return;
      }

      const matId =
        meshDef.current_matrix >= 0
          ? meshDef.current_matrix
          : mprimMatrices[Math.floor(pnMtxIdx / 3)] ?? 0;

      const x = posView.getFloat32(posIdx * 12, true);
      const y = posView.getFloat32(posIdx * 12 + 4, true);
      const z = posView.getFloat32(posIdx * 12 + 8, true);
      tmpPos.set(x, y, z);
      if (posMats[matId]) tmpPos.applyMatrix4(posMats[matId]);
      outPositions.push(tmpPos.x, tmpPos.y, tmpPos.z);

      if (nrmView && nrmIdx < nrmCount) {
        const nx = nrmView.getFloat32(nrmIdx * 12, true);
        const ny = nrmView.getFloat32(nrmIdx * 12 + 4, true);
        const nz = nrmView.getFloat32(nrmIdx * 12 + 8, true);
        tmpNrm.set(nx, ny, nz);
        if (nrmMats[matId]) tmpNrm.applyMatrix3(nrmMats[matId]).normalize();
        outNormals.push(tmpNrm.x, tmpNrm.y, tmpNrm.z);
      } else {
        outNormals.push(0, 1, 0);
      }

      if (uvView && uvIdx < uvCount) {
        const u = uvView.getFloat32(uvIdx * 8, true);
        const v = uvView.getFloat32(uvIdx * 8 + 4, true);
        outUVs.push(u, v);
      } else {
        outUVs.push(0, 0);
      }
    };

    for (const mprim of meshDef.mprims || []) {
      const s = slices[mprim.vertexDataBufferId];
      if (!s) continue;
      let cur = 0;
      while (cur + 4 <= s.byteLength) {
        const primType = s.getUint16(cur, true);
        const numVerts = s.getUint16(cur + 2, false);
        cur += 4;
        if (cur + numVerts * 52 > s.byteLength) break;

        const verts: { pn: number; p: number; n: number; uv: number }[] = [];
        for (let k = 0; k < numVerts; k++) {
          const base = cur + k * 52;
          verts.push({
            pn: s.getUint16(base, true),
            p: s.getUint16(base + 18, true),
            n: s.getUint16(base + 20, true),
            uv: s.getUint16(base + 26, true),
          });
        }
        cur += numVerts * 52;

        if (primType === 2) {
          // TRIANGLES
          for (let i = 0; i + 2 < verts.length; i += 3) {
            const a = verts[i];
            const b = verts[i + 1];
            const c = verts[i + 2];
            pushVertex(a.pn, a.p, a.n, a.uv, mprim.matrices);
            pushVertex(b.pn, b.p, b.n, b.uv, mprim.matrices);
            pushVertex(c.pn, c.p, c.n, c.uv, mprim.matrices);
          }
        } else if (primType === 3) {
          // TRIANGLE_STRIP
          for (let i = 0; i + 2 < verts.length; i++) {
            const v0 = verts[i];
            const v1 = verts[i + 1];
            const v2 = verts[i + 2];
            if (v0.p === v1.p || v1.p === v2.p || v0.p === v2.p) continue;
            if (i % 2 === 0) {
              pushVertex(v0.pn, v0.p, v0.n, v0.uv, mprim.matrices);
              pushVertex(v1.pn, v1.p, v1.n, v1.uv, mprim.matrices);
              pushVertex(v2.pn, v2.p, v2.n, v2.uv, mprim.matrices);
            } else {
              pushVertex(v0.pn, v0.p, v0.n, v0.uv, mprim.matrices);
              pushVertex(v2.pn, v2.p, v2.n, v2.uv, mprim.matrices);
              pushVertex(v1.pn, v1.p, v1.n, v1.uv, mprim.matrices);
            }
          }
        }
      }
    }

    if (outPositions.length === 0) continue;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(outPositions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(outNormals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(outUVs, 2));
    geo.computeBoundingSphere();

    const matDef = model.materials[dc.material];
    const texName = matDef?.samplers?.[0]?.mTexture;
    const texUrl = texName ? `./assets/mkwii_pack/texturas_png/${prefix}_${texName}.png` : undefined;
    const tex = texUrl ? getMKWiiTexture(texUrl) : null;

    const isOverlay = Boolean(
      matDef?.name?.toLowerCase().includes('eye') ||
        matDef?.name?.toLowerCase().includes('mouth') ||
        matDef?.xlu
    );

    const matColor = tintColor || '#ffffff';
    const fabricBump = getSuitFabricBumpTexture();
    const material = useHubertShader
      ? createHubertMaterial(matColor, 0.45, 0.1, tex)
      : new THREE.MeshPhysicalMaterial({
          color: matColor,
          roughness: 0.42,
          metalness: 0.08,
          clearcoat: 0.18,
          clearcoatRoughness: 0.35,
          sheen: 0.55,
          sheenRoughness: 0.55,
          sheenColor: new THREE.Color(0xe2e8f0),
          bumpMap: fabricBump,
          bumpScale: 0.015,
          envMapIntensity: 1.45,
          map: tex,
        });

    material.side = THREE.DoubleSide;
    if (isOverlay) {
      material.alphaTest = 0.2;
      material.transparent = true;
      material.polygonOffset = true;
      material.polygonOffsetFactor = -1;
      material.polygonOffsetUnits = -1;
    }

    const threeMesh = new THREE.Mesh(geo, material);
    threeMesh.name = meshDef.name || `part_${dc.poly}`;
    threeMesh.castShadow = true;
    threeMesh.receiveShadow = true;
    root.add(threeMesh);
  }

  // -------------------------------------------------------------
  // Synthesize and attach 3D Arcade Racing Helmet / Pilot Head
  // Eliminates headless pilots with aerodynamic helmets & visors
  // -------------------------------------------------------------
  const headBoneIndex = model.bones.findIndex((b) => /face|head/i.test(b.name));
  const modelInfo = getRiiModelById(characterId);
  const isLadoRacer = Boolean(isLado || characterId === 'lado_dog' || modelInfo.name.toLowerCase().includes('lado'));

  let headRadius = 12.8;
  if (modelInfo.weightClass === 'Light') {
    headRadius = 9.8;
  } else if (modelInfo.weightClass === 'Heavy') {
    headRadius = 14.2;
  }

  const headPos = new THREE.Vector3(0, 116.9, 0);
  if (headBoneIndex >= 0 && posedWorld[headBoneIndex]) {
    const tmpS = new THREE.Vector3();
    const tmpQ = new THREE.Quaternion();
    posedWorld[headBoneIndex].decompose(headPos, tmpQ, tmpS);
  } else {
    const bodyBox = new THREE.Box3().setFromObject(root);
    if (!bodyBox.isEmpty()) {
      headPos.set(0, bodyBox.max.y, pose === 'drive' ? 7.2 : 0);
    }
  }

  const headGroup = buildRacerHeadGroup(modelInfo, {
    headRadius,
    useHubertShader,
    isLado: isLadoRacer,
    pose,
    tintColor: tintColor || modelInfo.primaryColor,
  });

  headGroup.position.copy(headPos);
  // Forward tilt during driving pose to follow the spine's aerodynamic posture
  headGroup.rotation.x = pose === 'drive' ? 0.22 : 0;
  root.add(headGroup);

  // Normalize scale and ground pivot (feet/seat at Y = 0, centered X/Z, facing +Z)
  const box = new THREE.Box3().setFromObject(root);
  if (!box.isEmpty()) {
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const scale = size.y > 0.001 ? targetHeight / size.y : 0.01;
    root.scale.setScalar(scale);
    root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  }

  const wrapper = new THREE.Group();
  wrapper.add(root);
  return wrapper;
}

/**
 * Builds a high-detail 3D arcade racing helmet and head for drivers.
 * Features:
 * - Aerodynamic outer shell in racer primary color with Hubert toon shading
 * - Chin guard with dark intake grille
 * - Glossy aerodynamic visor (Cybernetic Neon Cyan HUD for Nova Apex, Amber Iridium for Nitro, etc.)
 * - Visor chrome pivot hinge bolts
 * - Top dorsal ridge aero fin and twin rear exhaust vents
 * - Racer number decal badge on helmet brow
 * - Lower rubber balaclava seal connecting to suit collar
 * - Specialized golden canine aviator pilot head with floppy ears & goggles for Lado
 */
export function buildRacerHeadGroup(
  modelInfo: RiiStudioModelInfo,
  options: {
    headRadius: number;
    useHubertShader?: boolean;
    isLado?: boolean;
    pose?: CharacterPoseMode;
    tintColor?: string;
  }
): THREE.Group {
  const { headRadius, useHubertShader = false, isLado = false, tintColor } = options;
  const headGroup = new THREE.Group();
  headGroup.name = `head_${modelInfo.id}`;

  const helmetColorHex = tintColor || modelInfo.primaryColor || '#06b6d4';
  const primaryMat = useHubertShader
    ? createHubertMaterial(helmetColorHex, 0.22, 0.45)
    : new THREE.MeshPhysicalMaterial({
        color: helmetColorHex,
        roughness: 0.14,
        metalness: 0.58,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        ior: 1.54,
        envMapIntensity: 2.0,
      });
  const darkMat = new THREE.MeshPhysicalMaterial({
    color: 0x111827,
    roughness: 0.55,
    metalness: 0.45,
    bumpMap: getCarbonBumpTexture(),
    bumpScale: 0.02,
    clearcoat: 0.35,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.06,
    metalness: 0.98,
    clearcoat: 1.0,
    envMapIntensity: 2.1,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    roughness: 0.12,
    metalness: 0.96,
    clearcoat: 1.0,
    envMapIntensity: 2.0,
  });

  if (isLado) {
    // -------------------------------------------------------------
    // LADO - PILOTO TROPICAL: Stylized Golden Canine Pilot Head
    // -------------------------------------------------------------
    const furMat = useHubertShader
      ? createHubertMaterial('#d97706', 0.65, 0.1)
      : new THREE.MeshPhysicalMaterial({
          color: 0xd97706,
          roughness: 0.72,
          sheen: 0.75,
          sheenRoughness: 0.5,
          sheenColor: new THREE.Color(0xfef3c7),
          bumpMap: getSuitFabricBumpTexture(),
          bumpScale: 0.02,
        });
    const muzzleMat = useHubertShader
      ? createHubertMaterial('#fde68a', 0.55, 0.1)
      : new THREE.MeshPhysicalMaterial({
          color: 0xfde68a,
          roughness: 0.65,
          sheen: 0.55,
          sheenRoughness: 0.55,
        });
    const noseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.8 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5, metalness: 0.2 });
    const lensMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.85 });

    // 1. Dog Head base
    const headGeo = new THREE.SphereGeometry(headRadius * 0.95, 20, 20);
    headGeo.scale(1.0, 1.05, 1.05);
    const headMesh = new THREE.Mesh(headGeo, furMat);
    headMesh.position.set(0, headRadius * 0.88, 0);
    headGroup.add(headMesh);

    // 2. Muzzle / Snout
    const muzzleGeo = new THREE.BoxGeometry(headRadius * 0.65, headRadius * 0.48, headRadius * 0.75);
    const muzzleMesh = new THREE.Mesh(muzzleGeo, muzzleMat);
    muzzleMesh.position.set(0, headRadius * 0.52, headRadius * 0.82);
    headGroup.add(muzzleMesh);

    // 3. Black Button Nose
    const noseGeo = new THREE.SphereGeometry(headRadius * 0.18, 12, 12);
    noseGeo.scale(1.1, 0.9, 1.2);
    const noseMesh = new THREE.Mesh(noseGeo, noseMat);
    noseMesh.position.set(0, headRadius * 0.68, headRadius * 1.22);
    headGroup.add(noseMesh);

    // 4. Expressive Arcade Eyes
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const eyeGeo = new THREE.SphereGeometry(headRadius * 0.2, 12, 12);
    const pupilGeo = new THREE.SphereGeometry(headRadius * 0.12, 10, 10);

    const leftEye = new THREE.Mesh(eyeGeo, whiteMat);
    leftEye.position.set(-headRadius * 0.32, headRadius * 0.9, headRadius * 0.76);
    const leftPupil = new THREE.Mesh(pupilGeo, eyeMat);
    leftPupil.position.set(-headRadius * 0.32, headRadius * 0.9, headRadius * 0.92);

    const rightEye = new THREE.Mesh(eyeGeo, whiteMat);
    rightEye.position.set(headRadius * 0.32, headRadius * 0.9, headRadius * 0.76);
    const rightPupil = new THREE.Mesh(pupilGeo, eyeMat);
    rightPupil.position.set(headRadius * 0.32, headRadius * 0.9, headRadius * 0.92);

    headGroup.add(leftEye, leftPupil, rightEye, rightPupil);

    // 5. Floppy Hound Ears
    const earGeo = new THREE.BoxGeometry(headRadius * 0.24, headRadius * 0.95, headRadius * 0.42);
    const leftEar = new THREE.Mesh(earGeo, furMat);
    leftEar.position.set(-headRadius * 0.92, headRadius * 0.7, 0);
    leftEar.rotation.z = 0.25;
    leftEar.rotation.y = 0.15;

    const rightEar = new THREE.Mesh(earGeo, furMat);
    rightEar.position.set(headRadius * 0.92, headRadius * 0.7, 0);
    rightEar.rotation.z = -0.25;
    rightEar.rotation.y = -0.15;
    headGroup.add(leftEar, rightEar);

    // 6. Vintage Aviator Leather Cap & Goggles on brow
    const capGeo = new THREE.SphereGeometry(headRadius * 0.98, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const capMesh = new THREE.Mesh(capGeo, leatherMat);
    capMesh.position.set(0, headRadius * 0.92, 0);
    headGroup.add(capMesh);

    // Goggles strap and brass/glass lenses
    const strapGeo = new THREE.BoxGeometry(headRadius * 2.02, headRadius * 0.14, headRadius * 0.08);
    const strapMesh = new THREE.Mesh(strapGeo, darkMat);
    strapMesh.position.set(0, headRadius * 1.15, headRadius * 0.35);
    headGroup.add(strapMesh);

    const lensGeo = new THREE.CylinderGeometry(headRadius * 0.24, headRadius * 0.24, headRadius * 0.12, 16);
    lensGeo.rotateX(Math.PI / 2);
    const leftLens = new THREE.Mesh(lensGeo, lensMat);
    leftLens.position.set(-headRadius * 0.35, headRadius * 1.25, headRadius * 0.88);
    const rightLens = leftLens.clone();
    rightLens.position.x = headRadius * 0.35;

    const rimGeo = new THREE.TorusGeometry(headRadius * 0.24, headRadius * 0.04, 8, 16);
    const leftRim = new THREE.Mesh(rimGeo, goldMat);
    leftRim.position.copy(leftLens.position);
    leftRim.position.z += headRadius * 0.05;
    const rightRim = leftRim.clone();
    rightRim.position.x = headRadius * 0.35;

    headGroup.add(leftLens, rightLens, leftRim, rightRim);

    // Neck ring
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(headRadius * 0.58, headRadius * 0.72, headRadius * 0.45, 16), leatherMat);
    neckMesh.position.set(0, headRadius * 0.12, 0);
    headGroup.add(neckMesh);

    return headGroup;
  }

  // -------------------------------------------------------------
  // ARCADE GP RACING HELMET: Full Aerodynamic Pilot Helmet
  // -------------------------------------------------------------

  // 1. Aerodynamic Outer Shell Dome
  const shellGeo = new THREE.SphereGeometry(headRadius, 24, 24);
  shellGeo.scale(1.0, 1.05, 1.08);
  const shellMesh = new THREE.Mesh(shellGeo, primaryMat);
  shellMesh.position.set(0, headRadius * 0.9, 0);
  shellMesh.castShadow = true;
  shellMesh.receiveShadow = true;
  headGroup.add(shellMesh);

  // 2. Full Face Protective Chin Bar & Mouth Guard (+Z)
  const chinGeo = new THREE.BoxGeometry(headRadius * 1.32, headRadius * 0.54, headRadius * 0.86);
  const chinMesh = new THREE.Mesh(chinGeo, primaryMat);
  chinMesh.position.set(0, headRadius * 0.4, headRadius * 0.62);
  chinMesh.castShadow = true;
  headGroup.add(chinMesh);

  // Front Intake Mesh Grille
  const intakeGeo = new THREE.BoxGeometry(headRadius * 0.54, headRadius * 0.18, headRadius * 0.12);
  const intakeMesh = new THREE.Mesh(intakeGeo, darkMat);
  intakeMesh.position.set(0, headRadius * 0.4, headRadius * 1.05);
  headGroup.add(intakeMesh);

  // 3. Eye Port Balaclava Interior Aperture
  const eyePortGeo = new THREE.BoxGeometry(headRadius * 1.36, headRadius * 0.48, headRadius * 0.18);
  const eyePortMesh = new THREE.Mesh(eyePortGeo, darkMat);
  eyePortMesh.position.set(0, headRadius * 0.88, headRadius * 0.65);
  headGroup.add(eyePortMesh);

  // 4. Glossy Aerodynamic Visor Shield (+Z)
  const isNovaApex = modelInfo.id === 'mb_mii_m' || modelInfo.name.includes('Nova');
  const isNitro = modelInfo.id === 'ma_mii_m' || modelInfo.name.includes('Nitro');
  const isVeloce = modelInfo.id === 'mb_mii_f' || modelInfo.name.includes('Veloce');
  const isTitan = modelInfo.id === 'lb_mii_m' || modelInfo.name.includes('Titan');

  let visorColor = 0x0f172a;
  let visorEmissive = 0x000000;
  let visorEmissiveIntensity = 0.0;
  let visorRoughness = 0.12;
  let visorMetalness = 0.92;

  if (isNovaApex) {
    // Nova Apex: Signature Cybernetic Neon Cyan HUD Visor
    visorColor = 0x06b6d4;
    visorEmissive = 0x0891b2;
    visorEmissiveIntensity = 0.85;
    visorRoughness = 0.06;
    visorMetalness = 0.88;
  } else if (isNitro) {
    // Kuro Nitro: Amber/Gold Iridium Mirror Visor
    visorColor = 0xf59e0b;
    visorEmissive = 0xb45309;
    visorEmissiveIntensity = 0.35;
    visorRoughness = 0.12;
    visorMetalness = 0.95;
  } else if (isVeloce) {
    // Estela Veloce: Fuchsia/Pink Mirror Visor
    visorColor = 0xec4899;
    visorEmissive = 0xbe185d;
    visorEmissiveIntensity = 0.3;
    visorRoughness = 0.1;
    visorMetalness = 0.92;
  } else if (isTitan) {
    // Titan Red: Smoked Ruby Mirror Visor
    visorColor = 0xef4444;
    visorEmissive = 0x991b1b;
    visorEmissiveIntensity = 0.25;
    visorRoughness = 0.15;
    visorMetalness = 0.9;
  }

  const visorMat = new THREE.MeshPhysicalMaterial({
    color: visorColor,
    emissive: visorEmissive,
    emissiveIntensity: visorEmissiveIntensity,
    roughness: Math.min(0.08, visorRoughness),
    metalness: visorMetalness,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    iridescence: 0.85,
    iridescenceIOR: 1.35,
    envMapIntensity: 2.2,
    transparent: true,
    opacity: 0.94,
  });

  const visorGeo = new THREE.BoxGeometry(headRadius * 1.44, headRadius * 0.5, headRadius * 0.32);
  const visorMesh = new THREE.Mesh(visorGeo, visorMat);
  visorMesh.position.set(0, headRadius * 0.9, headRadius * 0.72);
  headGroup.add(visorMesh);

  // For Nova Apex: Cybernetic Dual HUD Optic Beams inside Visor
  if (isNovaApex) {
    const hudMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const hudGeo = new THREE.BoxGeometry(headRadius * 0.32, headRadius * 0.06, headRadius * 0.04);
    const leftBeam = new THREE.Mesh(hudGeo, hudMat);
    leftBeam.position.set(-headRadius * 0.34, headRadius * 0.9, headRadius * 0.78);
    const rightBeam = leftBeam.clone();
    rightBeam.position.x = headRadius * 0.34;
    headGroup.add(leftBeam, rightBeam);

    // Antenna side crests for Cyber Racer #00
    const antGeo = new THREE.BoxGeometry(headRadius * 0.08, headRadius * 0.45, headRadius * 0.18);
    const leftAnt = new THREE.Mesh(antGeo, chromeMat);
    leftAnt.position.set(-headRadius * 1.04, headRadius * 1.35, -headRadius * 0.1);
    leftAnt.rotation.z = -0.3;
    const rightAnt = leftAnt.clone();
    rightAnt.position.x = headRadius * 1.04;
    rightAnt.rotation.z = 0.3;
    headGroup.add(leftAnt, rightAnt);
  }

  // 5. Visor Pivot Screws / Mounting Discs (Left & Right)
  const hingeGeo = new THREE.CylinderGeometry(headRadius * 0.16, headRadius * 0.16, headRadius * 0.08, 16);
  hingeGeo.rotateZ(Math.PI / 2);

  const leftHinge = new THREE.Mesh(hingeGeo, chromeMat);
  leftHinge.position.set(-headRadius * 1.01, headRadius * 0.9, headRadius * 0.18);
  const rightHinge = leftHinge.clone();
  rightHinge.position.x = headRadius * 1.01;
  headGroup.add(leftHinge, rightHinge);

  // 6. Aerodynamic Dorsal Ridge / Crest Fin (Top Center)
  const crestGeo = new THREE.BoxGeometry(headRadius * 0.14, headRadius * 0.26, headRadius * 1.38);
  const crestMat = isNovaApex || isNitro ? chromeMat : darkMat;
  const crestMesh = new THREE.Mesh(crestGeo, crestMat);
  crestMesh.position.set(0, headRadius * 1.95, -headRadius * 0.1);
  headGroup.add(crestMesh);

  // 7. Rear Aerodynamic Exhaust Diffusers (-Z)
  const exhaustGeo = new THREE.BoxGeometry(headRadius * 0.28, headRadius * 0.14, headRadius * 0.18);
  const leftExhaust = new THREE.Mesh(exhaustGeo, darkMat);
  leftExhaust.position.set(-headRadius * 0.42, headRadius * 0.58, -headRadius * 0.98);
  const rightExhaust = leftExhaust.clone();
  rightExhaust.position.x = headRadius * 0.42;
  headGroup.add(leftExhaust, rightExhaust);

  // 8. Driver Number Decal Badge on Helmet Brow
  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 128;
  badgeCanvas.height = 128;
  const bCtx = badgeCanvas.getContext('2d');
  if (bCtx) {
    bCtx.fillStyle = '#0f172a';
    bCtx.beginPath();
    bCtx.arc(64, 64, 58, 0, Math.PI * 2);
    bCtx.fill();

    bCtx.strokeStyle = helmetColorHex;
    bCtx.lineWidth = 10;
    bCtx.stroke();

    bCtx.fillStyle = '#ffffff';
    bCtx.font = 'bold 54px sans-serif';
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.fillText(modelInfo.number || '01', 64, 65);
  }
  const badgeTex = new THREE.CanvasTexture(badgeCanvas);
  badgeTex.colorSpace = THREE.SRGBColorSpace;
  const badgeMat = new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true });
  const badgeMesh = new THREE.Mesh(new THREE.PlaneGeometry(headRadius * 0.48, headRadius * 0.48), badgeMat);
  badgeMesh.position.set(0, headRadius * 1.42, headRadius * 0.78);
  badgeMesh.rotation.x = -0.25;
  headGroup.add(badgeMesh);

  // 9. Lower Neck Seal / Balaclava Collar Gasket
  const neckGeo = new THREE.CylinderGeometry(headRadius * 0.62, headRadius * 0.78, headRadius * 0.45, 16);
  const neckMesh = new THREE.Mesh(neckGeo, darkMat);
  neckMesh.position.set(0, headRadius * 0.1, 0);
  headGroup.add(neckMesh);

  return headGroup;
}

let cachedCarbonBumpTex: THREE.CanvasTexture | null = null;
let cachedTireTreadTex: THREE.CanvasTexture | null = null;
let cachedSuitFabricTex: THREE.CanvasTexture | null = null;

export function getCarbonBumpTexture(): THREE.CanvasTexture {
  if (cachedCarbonBumpTex) return cachedCarbonBumpTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#202020';
    ctx.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        ctx.fillStyle = (x + y) % 16 === 0 ? '#909090' : '#404040';
        ctx.fillRect(x, y, 6, 4);
        ctx.fillStyle = (x + y) % 16 === 0 ? '#404040' : '#909090';
        ctx.fillRect(x + 2, y + 4, 6, 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  cachedCarbonBumpTex = tex;
  return tex;
}

export function getTireTreadBumpTexture(): THREE.CanvasTexture {
  if (cachedTireTreadTex) return cachedTireTreadTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#555555';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#c8c8c8';
    for (let y = 0; y < 128; y += 16) {
      ctx.fillRect(8, y + 2, 46, 8);
      ctx.fillRect(74, y + 8, 46, 8);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  cachedTireTreadTex = tex;
  return tex;
}

export function getSuitFabricBumpTexture(): THREE.CanvasTexture {
  if (cachedSuitFabricTex) return cachedSuitFabricTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#a8a8a8';
    for (let y = 0; y < 64; y += 4) {
      for (let x = 0; x < 64; x += 4) {
        if ((x + y) % 8 === 0) ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  cachedSuitFabricTex = tex;
  return tex;
}

/**
 * Creates Hubert Toon / Cel Shader Material with stepped shading and arcade rim lighting.
 */
export function createHubertMaterial(
  color: THREE.ColorRepresentation,
  roughness: number = 0.25,
  metalness: number = 0.45,
  map?: THREE.Texture | null
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    map: map || null,
  });

  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      vec3 worldNormal = normalize(vNormal);
      vec3 cameraDir = normalize(vViewPosition);

      float rim = 1.0 - max(0.0, dot(cameraDir, worldNormal));
      float hubertRim = pow(rim, 3.2);
      gl_FragColor.rgb += vec3(0.08, 0.45, 0.95) * hubertRim * 0.6;

      float brightness = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
      float celFactor = brightness > 0.65 ? 1.08 : brightness > 0.3 ? 0.94 : 0.76;
      gl_FragColor.rgb *= celFactor;

      float lum = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
      gl_FragColor.rgb = mix(vec3(lum), gl_FragColor.rgb, 1.25);

      #include <dithering_fragment>
      `
    );
  };

  return mat;
}

/**
 * Build 3D Racing Go-Kart (facing +Z) with seated real RiiStudio JSON/BIN Driver & Realistic RTX PBR.
 */
export function buildComposite3DKart(
  modelInfo: RiiStudioModelInfo,
  options: { useHubertShader?: boolean; tintColor?: string; onModelReady?: () => void } = {}
): THREE.Group {
  const { useHubertShader = false, tintColor, onModelReady } = options;
  const group = new THREE.Group();
  const kartColor = tintColor || modelInfo.primaryColor;
  const carbonBump = getCarbonBumpTexture();
  const tireBump = getTireTreadBumpTexture();

  const primaryMat = useHubertShader
    ? createHubertMaterial(kartColor, 0.2, 0.5)
    : new THREE.MeshPhysicalMaterial({
        color: kartColor,
        roughness: 0.14,
        metalness: 0.62,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        ior: 1.52,
        envMapIntensity: 2.0,
      });
  const darkMat = new THREE.MeshPhysicalMaterial({
    color: 0x111827,
    roughness: 0.48,
    metalness: 0.45,
    clearcoat: 0.45,
    bumpMap: carbonBump,
    bumpScale: 0.025,
    envMapIntensity: 1.35,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.05,
    metalness: 0.98,
    clearcoat: 1.0,
    envMapIntensity: 2.2,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    roughness: 0.1,
    metalness: 0.96,
    clearcoat: 1.0,
    envMapIntensity: 2.1,
  });

  // 1. Decal canvas
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = kartColor;
    ctx.beginPath();
    ctx.moveTo(0, 30);
    ctx.lineTo(512, 0);
    ctx.lineTo(512, 110);
    ctx.lineTo(0, 170);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(0, 170);
    ctx.lineTo(512, 110);
    ctx.lineTo(512, 135);
    ctx.lineTo(0, 195);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(256, 128, 85, 65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 78px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(modelInfo.number, 256, 128);

    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('KART 3D GP', 256, 215);
  }
  const decalTex = new THREE.CanvasTexture(canvas);
  decalTex.colorSpace = THREE.SRGBColorSpace;
  const decalMat = useHubertShader
    ? createHubertMaterial('#ffffff', 0.25, 0.3, decalTex)
    : new THREE.MeshPhysicalMaterial({
        map: decalTex,
        roughness: 0.16,
        metalness: 0.22,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.85,
      });

  // 2. Carbon-Fiber Tubular Subframe Chassis (facing +Z)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 2.7), darkMat);
  chassis.position.set(0, 0.22, -0.15);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  const leftBar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7), chromeMat);
  leftBar.rotation.x = Math.PI / 2;
  leftBar.position.set(-0.82, 0.25, -0.15);
  const rightBar = leftBar.clone();
  rightBar.position.set(0.82, 0.25, -0.15);
  group.add(leftBar, rightBar);

  // 3. Aerodynamic Front Nose Fairing (+Z)
  const noseWing = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 0.7), primaryMat);
  noseWing.position.set(0, 0.32, 1.15);
  noseWing.castShadow = true;
  const nosePlate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.32, 0.85), decalMat);
  nosePlate.position.set(0, 0.42, 1.05);
  nosePlate.rotation.x = -0.24;
  nosePlate.castShadow = true;
  group.add(noseWing, nosePlate);

  // 4. Front Nassau Shield & Clear Polycarbonate Visor Screen (+Z)
  const nassau = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.82, 0.07), decalMat);
  nassau.position.set(0, 0.88, 0.48);
  nassau.rotation.x = 0.34;
  group.add(nassau);

  // 5. Side Pods with Carbon Lower Skirts
  const podGeo = new THREE.BoxGeometry(0.42, 0.35, 1.7);
  const leftPod = new THREE.Mesh(podGeo, decalMat);
  leftPod.position.set(-0.92, 0.35, -0.2);
  leftPod.castShadow = true;
  const rightPod = new THREE.Mesh(podGeo, decalMat);
  rightPod.position.set(0.92, 0.35, -0.2);
  rightPod.castShadow = true;
  group.add(leftPod, rightPod);

  // 6. Molded Carbon Bucket Racing Seat
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.14), darkMat);
  seatBack.position.set(0, 0.78, -0.62);
  seatBack.rotation.x = -0.2;
  const seatBottom = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 0.65), darkMat);
  seatBottom.position.set(0, 0.35, -0.35);
  group.add(seatBack, seatBottom);

  // 7. Steering Column & Wheel (+Z)
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.68), chromeMat);
  col.rotation.x = Math.PI / 4;
  col.position.set(0, 0.78, 0.25);
  const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.038, 10, 20), darkMat);
  wheelRing.rotation.x = Math.PI / 4;
  wheelRing.position.set(0, 1.02, 0.36);
  group.add(col, wheelRing);

  // 8. Real RiiStudio 3D Driver Character seated in the kart
  const driverSeatMount = new THREE.Group();
  driverSeatMount.position.set(0, 0.32, -0.28);
  group.add(driverSeatMount);

  // Lightweight temporary silhouette while JSON/BIN streams in (<30ms)
  const tempDriver = new THREE.Group();
  const tempHelmet = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 12), primaryMat);
  tempHelmet.position.set(0, 0.9, 0);
  tempDriver.add(tempHelmet);
  driverSeatMount.add(tempDriver);

  buildRiiStudioCharacterMesh(modelInfo.id, {
    pose: 'drive',
    useHubertShader,
    targetHeight: 1.38,
    isLado: modelInfo.id === 'lado_dog' || modelInfo.name.toLowerCase().includes('lado'),
  })
    .then((charMesh) => {
      driverSeatMount.remove(tempDriver);
      driverSeatMount.add(charMesh);
      onModelReady?.();
    })
    .catch((err) => {
      console.warn(`RiiStudio load fallback for ${modelInfo.id}:`, err);
    });

  // 9. Wheels with Gold Rims, Ventilated Brake Discs & Treaded Slick Tires
  const frontTireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.34, 22);
  frontTireGeo.rotateZ(Math.PI / 2);
  const rearTireGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.5, 22);
  rearTireGeo.rotateZ(Math.PI / 2);

  const tireMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.72,
    metalness: 0.05,
    bumpMap: tireBump,
    bumpScale: 0.04,
  });
  const discGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.08, 16);
  discGeo.rotateZ(Math.PI / 2);
  const caliperMat = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.25, metalness: 0.6, clearcoat: 0.8 });
  const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.36, 14);
  hubGeo.rotateZ(Math.PI / 2);

  const wheelPositions = [
    { pos: [-0.98, 0.38, 0.72], isRear: false },
    { pos: [0.98, 0.38, 0.72], isRear: false },
    { pos: [-1.05, 0.46, -1.15], isRear: true },
    { pos: [1.05, 0.46, -1.15], isRear: true },
  ];

  wheelPositions.forEach(({ pos, isRear }) => {
    const wGroup = new THREE.Group();
    const tire = new THREE.Mesh(isRear ? rearTireGeo : frontTireGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(hubGeo, goldMat);
    const brakeDisc = new THREE.Mesh(discGeo, chromeMat);
    brakeDisc.position.x = pos[0] < 0 ? 0.12 : -0.12;
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.14), caliperMat);
    caliper.position.set(pos[0] < 0 ? 0.12 : -0.12, 0.14, -0.1);
    wGroup.add(tire, rim, brakeDisc, caliper);
    wGroup.position.set(pos[0], pos[1], pos[2]);
    group.add(wGroup);
  });

  // 10. Rear Engine, Rear Diffuser Wing & Dual Titanium Chrome Muffler (-Z)
  const eng = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.5), darkMat);
  eng.position.set(0, 0.5, -1.08);
  const rearWing = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.42), primaryMat);
  rearWing.position.set(0, 1.08, -1.38);
  rearWing.rotation.x = 0.14;
  const mufflerMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.06,
    metalness: 0.98,
    iridescence: 0.65,
    clearcoat: 1.0,
    envMapIntensity: 2.2,
  });
  const mufflerL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.75, 14), mufflerMat);
  mufflerL.rotation.x = Math.PI / 2;
  mufflerL.position.set(-0.45, 0.68, -1.45);
  const mufflerR = mufflerL.clone();
  mufflerR.position.set(0.45, 0.68, -1.45);
  group.add(eng, rearWing, mufflerL, mufflerR);

  return group;
}

/**
 * Loads standard GLTF or GLB 3D model.
 */
export async function loadGLTFModel(url: string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        resolve(gltf.scene);
      },
      undefined,
      (error) => {
        console.warn(`Could not load GLTF from ${url}:`, error);
        reject(error);
      }
    );
  });
}
