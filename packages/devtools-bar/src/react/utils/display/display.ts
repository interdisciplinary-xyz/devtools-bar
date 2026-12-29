/** Small display helpers for the bar's readouts and links. */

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
