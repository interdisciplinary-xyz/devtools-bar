import type { DevtoolsBarLegacyFoldKey } from '../../components/devtools-bar/devtools-bar.constants';

/**
 * Fold persistence. One localStorage key for every shell of an app: the
 * fold is a statement about the bar, not about the page under it, and all
 * shells (site, /app, /admin, /api/docs) share one origin.
 *
 * Every access is wrapped: in private mode or with site data blocked,
 * reading storage THROWS rather than returning null. The bar has a correct
 * default (open) and no reason to report that.
 */
export function readFolded(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined,
  key: string,
  legacy: readonly DevtoolsBarLegacyFoldKey[] = []
): boolean {
  if (!storage) {
    return false;
  }
  try {
    const current = storage.getItem(key);
    if (current !== null) {
      return current === '1';
    }
    // First run on the package: adopt the pre-package choice, once.
    for (const { key: oldKey, foldedValue } of legacy) {
      const old = storage.getItem(oldKey);
      if (old !== null) {
        const folded = old === foldedValue;
        storage.setItem(key, folded ? '1' : '0');
        storage.removeItem(oldKey);
        return folded;
      }
    }
  } catch {
    // Blocked storage: stay open.
  }
  return false;
}

export function writeFolded(
  storage: Pick<Storage, 'setItem'> | undefined,
  key: string,
  folded: boolean
): void {
  try {
    storage?.setItem(key, folded ? '1' : '0');
  } catch {
    // The fold still works for this page; it just isn't remembered.
  }
}

/** The largest breakpoint whose min-width the viewport reaches, else `xs`. */
export function activeBreakpoint(
  width: number,
  breakpoints: Readonly<Record<string, number>>
): string {
  let name = 'xs';
  let best = -1;
  for (const [bp, min] of Object.entries(breakpoints)) {
    if (width >= min && min > best) {
      name = bp;
      best = min;
    }
  }
  return name;
}

/** `Design system` → `design-system`, for test ids. */
export const slugify = (label: string): string =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Drop `devOnly` links outside `next dev` (they 404 in a local production build). */
export const visibleLinks = <T extends { devOnly?: boolean }>(
  links: readonly T[],
  isDevelopment: boolean
): T[] => links.filter((link) => isDevelopment || !link.devOnly);
