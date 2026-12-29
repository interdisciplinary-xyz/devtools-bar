/** A corner of the viewport the launcher snaps to. */
export type LauncherCorner =
  'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export const LAUNCHER_CORNERS: readonly LauncherCorner[] = [
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
];

const isCorner = (value: unknown): value is LauncherCorner =>
  LAUNCHER_CORNERS.includes(value as LauncherCorner);

/** The corner nearest to a point, by which half of the viewport it is in. */
export function nearestCorner(
  point: { x: number; y: number },
  viewport: { width: number; height: number }
): LauncherCorner {
  const vertical = point.y < viewport.height / 2 ? 'top' : 'bottom';
  const horizontal = point.x < viewport.width / 2 ? 'left' : 'right';
  return `${vertical}-${horizontal}`;
}

/**
 * The corner an arrow key moves to: Up/Down change the row, Left/Right the
 * column. Any other key leaves the corner as it is.
 */
export function cornerAfterArrow(
  corner: LauncherCorner,
  key: string
): LauncherCorner {
  const [vertical, horizontal] = corner.split('-') as [string, string];
  switch (key) {
    case 'ArrowUp':
      return `top-${horizontal}` as LauncherCorner;
    case 'ArrowDown':
      return `bottom-${horizontal}` as LauncherCorner;
    case 'ArrowLeft':
      return `${vertical}-left` as LauncherCorner;
    case 'ArrowRight':
      return `${vertical}-right` as LauncherCorner;
    default:
      return corner;
  }
}

/**
 * Every access is wrapped: with site data blocked, reading storage throws.
 * The launcher has a correct default and no reason to report that.
 */
export function readCorner(
  storage: Pick<Storage, 'getItem'> | undefined,
  key: string,
  fallback: LauncherCorner
): LauncherCorner {
  try {
    const stored = storage?.getItem(key);
    return isCorner(stored) ? stored : fallback;
  } catch {
    return fallback;
  }
}

export function writeCorner(
  storage: Pick<Storage, 'setItem'> | undefined,
  key: string,
  corner: LauncherCorner
): void {
  try {
    storage?.setItem(key, corner);
  } catch {
    // The corner still moves for this page; it just isn't remembered.
  }
}
