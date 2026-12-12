/**
 * Cargo Master 3D - .actualizm.png Version Update Engine
 * Manages version compatibility (v1.0.0 vs v5.0.0) and generates/applies
 * the temporary update payload file ".actualizm.png".
 */

import { ActualizmPatch, VersionNumber } from './types';

export const CURRENT_DEVICE_VERSION: VersionNumber = '1.0.0';
export const PEER_DEVICE_VERSION: VersionNumber = '5.0.0';

/**
 * Creates a visual image payload card for ".actualizm.png" using HTML5 2D Canvas.
 */
export function generateActualizmPatchImage(versionFrom: VersionNumber = '1.0.0', versionTo: VersionNumber = '5.0.0'): string {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background - High-tech dark metallic card
  const bgGrad = ctx.createLinearGradient(0, 0, 600, 360);
  bgGrad.addColorStop(0, '#0f172a');
  bgGrad.addColorStop(0.5, '#1e1b4b');
  bgGrad.addColorStop(1, '#0284c7');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 600, 360);

  // Border frame
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 580, 340);

  // Diagonal tech pattern lines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
  ctx.lineWidth = 1.5;
  for (let i = -300; i < 900; i += 25) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 300, 360);
    ctx.stroke();
  }

  // Header Title
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('PARCHE TEMPORAL DE ACTUALIZACIÓN', 30, 48);

  // File Badge Name
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 32px monospace';
  ctx.fillText('.actualizm.png', 30, 92);

  // Version Sync Info Box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
  ctx.fillRect(30, 115, 360, 110);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(30, 115, 360, 110);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px monospace';
  ctx.fillText('DISPOSITIVO EMISOR: v' + versionTo, 45, 142);
  ctx.fillText('DISPOSITIVO RECEPTOR: v' + versionFrom, 45, 165);

  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('ESTADO: SINCRO OVER-CABLE OK', 45, 198);

  // Unlocks List
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('• Desbloqueo Vehículo: Cyber Hauler 5.0', 30, 255);
  ctx.fillText('• Desbloqueo Chofer: Cyber Driver v5.0', 30, 278);
  ctx.fillText('• Protocolo Multijugador Direct USB-C 10Gbps', 30, 301);

  // Simulated Matrix/Data Payload Grid on the right
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(415, 115, 150, 205);
  ctx.strokeStyle = '#f59e0b';
  ctx.strokeRect(415, 115, 150, 205);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '10px monospace';
  const dataBlock = [
    '0x7F4A 0x891B',
    'ACTUALIZM_V5',
    'CRC32: 9A4F',
    'PAYLOAD_OK',
    'TEMP_SYNC',
    'USB_OTG_OK',
    '0101100100',
    'BUILD_2026',
  ];
  dataBlock.forEach((line, index) => {
    ctx.fillText(line, 425, 140 + index * 22);
  });

  // Stamp at bottom
  ctx.fillStyle = '#64748b';
  ctx.font = '11px monospace';
  ctx.fillText('CARGO MASTER 3D - COMPATIBILITY SHIELD ACTIVE', 30, 332);

  return canvas.toDataURL('image/png');
}

export function createActualizmPatchObject(versionFrom: VersionNumber = '1.0.0', versionTo: VersionNumber = '5.0.0'): ActualizmPatch {
  const dataUrl = generateActualizmPatchImage(versionFrom, versionTo);
  return {
    fileName: '.actualizm.png',
    versionFrom,
    versionTo,
    timestamp: Date.now(),
    sizeKb: 248.5,
    checksum: 'CRC32-ACTUALIZM-' + Math.floor(Math.random() * 899999 + 100000),
    featureUnlocks: [
      'Multijugador Híbrido v1.0 <-> v5.0',
      'Camión Especial Cyber Hauler 5.0',
      'Personaje Cyber Driver v5.0',
      'Grúa Asistida por Pulso Magnético',
    ],
    dataUrl,
  };
}

export function downloadActualizmPNG(patch: ActualizmPatch) {
  const dataUrl = patch.dataUrl || generateActualizmPatchImage(patch.versionFrom, patch.versionTo);
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = '.actualizm.png';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

const PATCH_KEY = 'cargo_master_actualizm_patch_installed';

export function isActualizmPatchInstalled(): boolean {
  try {
    return localStorage.getItem(PATCH_KEY) === 'true';
  } catch {
    return false;
  }
}

export function installActualizmPatch() {
  try {
    localStorage.setItem(PATCH_KEY, 'true');
  } catch (e) {
    console.warn('Could not store patch state:', e);
  }
}

export function removeActualizmPatch() {
  try {
    localStorage.removeItem(PATCH_KEY);
  } catch (e) {
    console.warn('Could not clear patch state:', e);
  }
}
