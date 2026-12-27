export const JIGSAW_GRID_SIZE = 3;
export const JIGSAW_TILE_COUNT = JIGSAW_GRID_SIZE * JIGSAW_GRID_SIZE;

/**
 * Generates a deterministic, guaranteed-unsolved 3×3 permutation.
 */
export function createShuffledJigsaw(seed = 1): number[] {
  const arr = Array.from({ length: JIGSAW_TILE_COUNT }, (_, i) => i);
  let state = (Math.floor(seed * 9301) + 49297) % 233280;
  const rand = () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Ensure at least a clear visual shuffle (never accidentally solved on start)
  if (isJigsawSolved(arr)) {
    [arr[0], arr[4]] = [arr[4], arr[0]];
    [arr[2], arr[8]] = [arr[8], arr[2]];
  }
  return arr;
}

export function swapJigsawTiles(tiles: readonly number[], a: number, b: number): number[] {
  if (a === b || a < 0 || b < 0 || a >= tiles.length || b >= tiles.length) {
    return [...tiles];
  }
  const next = [...tiles];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

export function isJigsawSolved(tiles: readonly number[]): boolean {
  return tiles.length === JIGSAW_TILE_COUNT && tiles.every((val, idx) => val === idx);
}

export function countJigsawCorrect(tiles: readonly number[]): number {
  let ok = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === i) ok++;
  }
  return ok;
}
