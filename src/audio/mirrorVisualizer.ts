export type MirrorSceneTheme = 'castle_storm' | 'voltaic_lab' | 'crypt_specters';

export interface MirrorSceneOption {
  id: MirrorSceneTheme;
  label: string;
  shortLabel: string;
  primaryHex: string;
  secondaryHex: string;
  description: string;
}

export const MIRROR_SCENE_OPTIONS: readonly MirrorSceneOption[] = [
  {
    id: 'castle_storm',
    label: 'Castillo y Tormenta',
    shortLabel: 'Castillo',
    primaryHex: '#d94848',
    secondaryHex: '#f5cf87',
    description: 'Luna llena, torres góticas, murciélagos y relámpagos al ritmo de los graves.',
  },
  {
    id: 'voltaic_lab',
    label: 'Laboratorio Voltaico',
    shortLabel: 'Laboratorio',
    primaryHex: '#72d4ff',
    secondaryHex: '#a78bfa',
    description: 'Bobinas Tesla y arcos eléctricos reactivos a las notas más agudas.',
  },
  {
    id: 'crypt_specters',
    label: 'Cripta Espectral',
    shortLabel: 'Cripta',
    primaryHex: '#63d2ba',
    secondaryHex: '#d4af72',
    description: 'Fuegos fatuos, niebla nocturna y órgano espectral en la penumbra.',
  },
] as const;

export interface AudioTelemetryFrame {
  energy: number;
  bass: number;
  mid: number;
  treble: number;
  bars: number[];
}

export function suggestMirrorThemeForTrack(
  trackId: string,
  title = '',
): MirrorSceneTheme {
  const hay = `${trackId} ${title}`.toLowerCase();
  if (
    hay.includes('anatomy') ||
    hay.includes('frankenstein') ||
    hay.includes('volta') ||
    hay.includes('lab')
  ) {
    return 'voltaic_lab';
  }
  if (
    hay.includes('crown') ||
    hay.includes('stone') ||
    hay.includes('crypt') ||
    hay.includes('cripta') ||
    hay.includes('brides')
  ) {
    return 'crypt_specters';
  }
  return 'castle_storm';
}

export function computeAudioTelemetryBands(
  bins: ArrayLike<number> | null | undefined,
  isPlaying: boolean,
  elapsedSec: number,
  barCount = 18,
): AudioTelemetryFrame {
  const safeCount = Math.max(4, Math.min(48, Math.floor(barCount)));
  const bars: number[] = new Array(safeCount).fill(0);

  let hasLiveSignal = false;
  let totalRaw = 0;
  let bassSum = 0;
  let bassCount = 0;
  let midSum = 0;
  let midCount = 0;
  let trebleSum = 0;
  let trebleCount = 0;

  if (bins && bins.length > 0 && isPlaying) {
    const len = bins.length;
    for (let i = 0; i < len; i++) {
      const val = (bins[i] || 0) / 255;
      totalRaw += val;
      if (i < Math.max(1, Math.floor(len * 0.2))) {
        bassSum += val;
        bassCount++;
      } else if (i < Math.max(2, Math.floor(len * 0.6))) {
        midSum += val;
        midCount++;
      } else {
        trebleSum += val;
        trebleCount++;
      }
    }
    hasLiveSignal = totalRaw > 0.08;

    if (hasLiveSignal) {
      for (let b = 0; b < safeCount; b++) {
        const idx = Math.min(len - 1, Math.floor((b / safeCount) * len * 0.8));
        bars[b] = Math.max(0.06, Math.min(1, (bins[idx] || 0) / 255));
      }
    }
  }

  if (hasLiveSignal) {
    const bass = Math.min(1, (bassSum / Math.max(1, bassCount)) * 1.15);
    const mid = Math.min(1, (midSum / Math.max(1, midCount)) * 1.2);
    const treble = Math.min(1, (trebleSum / Math.max(1, trebleCount)) * 1.35);
    const energy = Math.min(1, bass * 0.45 + mid * 0.35 + treble * 0.2);
    return { energy, bass, mid, treble, bars };
  }

  // Fallback harmonic cadence when paused or before Web Audio analyzer buffers populate
  if (!isPlaying) {
    const idlePulse = 0.08 + 0.04 * Math.sin(elapsedSec * 1.2);
    for (let b = 0; b < safeCount; b++) {
      bars[b] = 0.05 + 0.04 * Math.sin(elapsedSec * 1.3 + b * 0.45);
    }
    return {
      energy: idlePulse,
      bass: idlePulse,
      mid: idlePulse * 0.9,
      treble: idlePulse * 0.7,
      bars,
    };
  }

  const beat = Math.pow(0.5 + 0.5 * Math.sin(elapsedSec * 3.14), 2.4);
  const shimmer = 0.5 + 0.5 * Math.sin(elapsedSec * 6.28 + 0.7);
  for (let b = 0; b < safeCount; b++) {
    const wave =
      0.24 +
      0.32 * beat * Math.exp(-Math.abs(b - safeCount * 0.28) * 0.14) +
      0.22 * shimmer * Math.abs(Math.sin(elapsedSec * 4.2 + b * 0.52));
    bars[b] = Math.max(0.1, Math.min(0.95, wave));
  }
  return {
    energy: 0.32 + 0.36 * beat,
    bass: 0.35 + 0.45 * beat,
    mid: 0.28 + 0.32 * shimmer,
    treble: 0.22 + 0.38 * Math.abs(Math.cos(elapsedSec * 5.1)),
    bars,
  };
}
