'use client';

import { usePathname } from 'next/navigation';
import {
  type CSSProperties,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { DEFAULT_DEV_STORAGE_PREFIX } from '../../../protocol.js';
import { useRecordRouteVisit } from '../../hooks/use-record-route-visit';
import { useResolveRouteNavigation } from '../../hooks/use-resolve-route-navigation';
import { useRouteAutoplay } from '../../hooks/use-route-autoplay';
import { useRouteAutoplayState } from '../../hooks/use-route-autoplay-state';
import {
  configureDevtoolsBar,
  getDevtoolsBarConfig,
} from '../../utils/devtools-bar-config';
import {
  activeBreakpoint,
  readFolded,
  slugify,
  visibleLinks,
  writeFolded,
} from '../../utils/fold-state';
import { isLocalHostname } from '../../utils/is-local-hostname';
import { type SlotsLayout, slotsLayout } from '../../utils/slots-layout';
import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconExternal,
  IconMore,
  IconWrench,
} from '../icons';
import { RequestLogger } from '../request-logger';
import { DevtoolsBarSwitch } from './components/devtools-bar-switch';
import {
  DEFAULT_BREAKPOINTS,
  DEVTOOLS_BAR_TEST_IDS,
  DEVTOOLS_BAR_Z_INDEX,
  type DevtoolsBarProps,
} from './devtools-bar.constants';

const IS_DEVELOPMENT = process.env.NODE_ENV === 'development';

// The bar renders nothing on the server (it waits for a local hostname), but
// the module is still evaluated there; no layout effect outside a browser.
const useBrowserLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

const px = (value: string) => Number.parseFloat(value) || 0;

const safeStorage = (): Storage | undefined => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
};

/**
 * The unified developer bar, pinned to the bottom of every shell.
 *
 * - The SERVER decides whether it may render at all (`shouldRenderDevtoolsBar`
 *   from `./next`); this component additionally renders only on a local
 *   hostname, resolved after mount so SSR and the first client render agree.
 * - Everything app-specific arrives as a prop or a pre-rendered slot; the host
 *   wraps it in an adapter that reads its own auth, brand and locale.
 *
 * Merged from three bars: empatalk's info row + API logger + route map +
 * switches, youdesc's `dev` toggle (a real button named by its visible text,
 * `aria-expanded`, full-height 44px targets, status/locale slots), and
 * respect.click's `devOnly` links.
 */
const NO_EXTRA_HOSTNAMES: readonly string[] = [];

export const DevtoolsBar = ({
  appId,
  brandLabel,
  links,
  storagePrefix = DEFAULT_DEV_STORAGE_PREFIX,
  legacyFoldKeys,
  user,
  locale,
  locales = [],
  defaultLocale = '',
  switches = [],
  slots = {},
  features = {},
  breakpoints = DEFAULT_BREAKPOINTS,
  shell = 'site',
  insetStart = '0px',
  spacer = true,
  zIndex = DEVTOOLS_BAR_Z_INDEX,
  reserveNextIndicator = IS_DEVELOPMENT,
  extraLocalHostnames = NO_EXTRA_HOSTNAMES,
}: DevtoolsBarProps) => {
  // First, before any hook or child reads storage keys / locale prefixes.
  configureDevtoolsBar({ storagePrefix, locales, defaultLocale });

  const requestLoggerOn = features.requestLogger ?? IS_DEVELOPMENT;
  const routeMapOn = requestLoggerOn && (features.routeMap ?? true);
  const viewportOn = features.viewport ?? true;
  const pathnameOn = features.pathname ?? true;
  const userOn = (features.user ?? true) && user !== undefined;

  const pathname = usePathname();
  const [isLocal, setIsLocal] = useState(false);
  const [folded, setFolded] = useState(false);
  const [viewport, setViewport] = useState<{ w: number; h: number } | null>(
    null
  );
  const [slotsMode, setSlotsMode] = useState<SlotsLayout>('inline');
  const [trayOpen, setTrayOpen] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const slotsRef = useRef<HTMLDivElement>(null);
  const foldRef = useRef<HTMLButtonElement>(null);
  const trayButtonRef = useRef<HTMLButtonElement>(null);
  const trayId = useId();
  const hasSlots = Boolean(slots.locale || slots.status || slots.end);

  // Before the early returns: visits must be recorded while folded too.
  useRecordRouteVisit(isLocal && routeMapOn);
  useResolveRouteNavigation(isLocal && routeMapOn);
  useRouteAutoplay(isLocal && routeMapOn);
  const autoplay = useRouteAutoplayState();

  useEffect(() => {
    setIsLocal(
      isLocalHostname(window.location.hostname, extraLocalHostnames)
    );
    setFolded(
      readFolded(
        safeStorage(),
        getDevtoolsBarConfig().storageKeys.local.TOOLBAR_COLLAPSED,
        legacyFoldKeys
      )
    );
    const update = () =>
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
    // Legacy keys are read once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Inline slots, or the tray when they'd leave the links no room. Measured
  // before paint and on every resize of the row or of the slots' content.
  useBrowserLayoutEffect(() => {
    const row = rowRef.current;
    const toggleEl = toggleRef.current;
    const end = endRef.current;
    const slotsEl = slotsRef.current;
    const fold = foldRef.current;
    if (!isLocal || folded || !hasSlots || !row || !toggleEl || !end || !slotsEl || !fold) {
      return;
    }
    const measure = () => {
      const rowStyle = getComputedStyle(row);
      const toggleStyle = getComputedStyle(toggleEl);
      const endStyle = getComputedStyle(end);
      const room =
        row.clientWidth -
        px(rowStyle.paddingInlineStart) -
        px(rowStyle.paddingInlineEnd) -
        (toggleEl.getBoundingClientRect().width +
          px(toggleStyle.marginInlineStart) +
          px(toggleStyle.marginInlineEnd)) -
        fold.getBoundingClientRect().width;
      setSlotsMode(
        slotsLayout({
          room,
          gap: px(rowStyle.columnGap),
          // Same in both modes: inline it's the natural width, in the tray
          // it's `max-content` (capped below the viewport, which never fits).
          slotsWidth: slotsEl.getBoundingClientRect().width,
          endExtras: px(endStyle.columnGap) + px(endStyle.borderInlineStartWidth),
          minActionsWidth:
            actionsRef.current?.firstElementChild?.getBoundingClientRect().width ?? 0,
          infoMinWidth: infoRef.current ? px(getComputedStyle(infoRef.current).minWidth) : 0,
        })
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    observer.observe(slotsEl);
    return () => observer.disconnect();
  }, [isLocal, folded, hasSlots]);

  const tray = hasSlots && slotsMode === 'tray';

  // The open tray closes on Escape (focus back on its button) and on a
  // pointer press outside it.
  useEffect(() => {
    if (!tray || !trayOpen) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setTrayOpen(false);
        trayButtonRef.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        !slotsRef.current?.contains(target) &&
        !trayButtonRef.current?.contains(target)
      ) {
        setTrayOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [tray, trayOpen]);

  if (!isLocal) {
    return null;
  }

  const toggle = () => {
    const next = !folded;
    setFolded(next);
    setTrayOpen(false);
    writeFolded(
      safeStorage(),
      getDevtoolsBarConfig().storageKeys.local.TOOLBAR_COLLAPSED,
      next
    );
  };

  const style = {
    '--dtb-z': zIndex,
    '--dtb-inset-start': insetStart,
  } as CSSProperties;

  // Public: `[data-devtools-bar][data-rows='2']` lets a host lift its own
  // fixed-bottom UI (cookie banner, sticky CTA) above the bar without
  // depending on internal class names. 44px per main row, +36px for the logger.
  const rows = !folded && requestLoggerOn ? 2 : 1;

  return (
    <>
      {/* Kept when folded too (one row): the folded tab still sits over
          the page's bottom-left corner. */}
      {spacer ? (
        <div
          aria-hidden
          className='dtb-spacer'
          data-rows={rows}
          data-devtools-bar-spacer=''
        />
      ) : null}
      <nav
        aria-label='Developer tools'
        data-devtools-bar=''
        data-open={!folded}
        data-rows={rows}
        data-shell={shell}
        data-reserve-next-indicator={reserveNextIndicator ? '' : undefined}
        data-testid={DEVTOOLS_BAR_TEST_IDS.ROOT}
        className='dtb-root'
        style={style}
      >
        <div ref={rowRef} className='dtb-row dtb-row--main'>
          {/*
            The toggle is also the bar's label: `dev` is its accessible name,
            so it announces as "Developer tools navigation, dev, button,
            expanded". No `aria-controls`: the content unmounts when folded.
          */}
          <button
            ref={toggleRef}
            type='button'
            onClick={toggle}
            aria-expanded={!folded}
            data-testid={DEVTOOLS_BAR_TEST_IDS.TOGGLE}
            className='dtb-toggle'
          >
            <IconWrench />
            dev
            {folded && autoplay.playing ? (
              <span className='dtb-tone-ok' title='Route-map autoplay is running'>
                ▶ {autoplay.attempted.length}
              </span>
            ) : null}
            {folded ? <IconChevronRight /> : <IconChevronLeft />}
          </button>

          {folded ? null : (
            <>
              {/* Info gives up its space first (down to 0) and scrolls; the
                  links come next, the end group never shrinks. */}
              <div ref={infoRef} className='dtb-info'>
                <span className='dtb-strong'>
                  {appId}
                  {brandLabel && brandLabel !== appId ? ` · ${brandLabel}` : ''}
                  {locale ? ` · ${locale}` : ''}
                </span>
                {viewportOn && viewport ? (
                  <span title='Viewport · active breakpoint'>
                    {viewport.w}×{viewport.h}{' '}
                    <span className='dtb-tone-accent'>
                      {activeBreakpoint(viewport.w, breakpoints)}
                    </span>
                  </span>
                ) : null}
                {pathnameOn ? (
                  <span className='dtb-truncate dtb-info-low' title={pathname ?? ''}>
                    {pathname}
                  </span>
                ) : null}
                {userOn ? (
                  <span className='dtb-info-low'>
                    {user?.email ? (
                      <>
                        {user.email} ·{' '}
                        <span className='dtb-strong'>{user.plan ?? 'free'}</span>
                        {user.role ? ` · ${user.role}` : null}
                      </>
                    ) : (
                      'anonymous'
                    )}
                  </span>
                ) : null}
              </div>

              {/* Links and switches scroll when they don't fit. The slots
                  never scroll (a scroller clips a slot's drop-up menu): when
                  they'd leave no room for one link they move to the tray, a
                  popover above the bar (see slotsLayout). */}
              <div ref={actionsRef} className='dtb-actions'>
                {visibleLinks(links, IS_DEVELOPMENT).map((link) => (
                  // Plain anchors: links cross into other `<html>` shells
                  // (/admin, /api/docs) and route handlers, which client-side
                  // navigation can't do.
                  <a
                    key={link.href}
                    href={link.href}
                    data-testid={DEVTOOLS_BAR_TEST_IDS.LINK(slugify(link.label))}
                    className='dtb-link'
                    {...(link.newTab
                      ? { target: '_blank', rel: 'noopener noreferrer' }
                      : {})}
                  >
                    {link.label}
                    {link.newTab ? <IconExternal size={10} /> : null}
                  </a>
                ))}
                {switches.map((item) => (
                  <DevtoolsBarSwitch key={item.id} {...item} />
                ))}
              </div>
              <div
                ref={endRef}
                className='dtb-end'
                data-slots={hasSlots ? slotsMode : undefined}
              >
                {tray ? (
                  <button
                    ref={trayButtonRef}
                    type='button'
                    onClick={() => setTrayOpen((open) => !open)}
                    aria-expanded={trayOpen}
                    aria-controls={trayId}
                    aria-label='More developer tools'
                    className='dtb-icon-button'
                  >
                    <IconMore size={14} />
                  </button>
                ) : null}
                <div
                  ref={slotsRef}
                  id={trayId}
                  className='dtb-slots'
                  data-open={tray ? String(trayOpen) : undefined}
                  role={tray ? 'group' : undefined}
                  aria-label={tray ? 'More developer tools' : undefined}
                >
                  {slots.locale}
                  {slots.status}
                  {slots.end}
                </div>
                <button
                  ref={foldRef}
                  type='button'
                  onClick={() => {
                    toggle();
                    // This button unmounts with the open row; keep focus on
                    // the bar instead of dropping it to <body>.
                    toggleRef.current?.focus();
                  }}
                  aria-label='Fold developer tools'
                  className='dtb-icon-button'
                >
                  <IconChevronDown size={14} />
                </button>
              </div>
            </>
          )}
        </div>

        {!folded && requestLoggerOn ? (
          <RequestLogger routeMap={routeMapOn} />
        ) : null}
      </nav>
    </>
  );
};
