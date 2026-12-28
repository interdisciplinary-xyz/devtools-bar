'use client';

import { usePathname } from 'next/navigation';
import { type CSSProperties, useEffect, useState } from 'react';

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
import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconExternal,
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

  // Before the early returns: visits must be recorded while folded too.
  useRecordRouteVisit(isLocal && routeMapOn);
  useResolveRouteNavigation(isLocal && routeMapOn);
  useRouteAutoplay(isLocal && routeMapOn);
  const autoplay = useRouteAutoplayState();

  useEffect(() => {
    setIsLocal(isLocalHostname(window.location.hostname));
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

  if (!isLocal) {
    return null;
  }

  const toggle = () => {
    const next = !folded;
    setFolded(next);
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
        <div className='dtb-row dtb-row--main'>
          {/*
            The toggle is also the bar's label: `dev` is its accessible name,
            so it announces as "Developer tools navigation, dev, button,
            expanded". No `aria-controls`: the content unmounts when folded.
          */}
          <button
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
              {/* Info scrolls on narrow viewports; the actions stay outside
                  the scroller so a drop-up menu in a slot isn't clipped. */}
              <div className='dtb-info'>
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
                  <span className='dtb-truncate' title={pathname ?? ''}>
                    {pathname}
                  </span>
                ) : null}
                {userOn ? (
                  <span>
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

              {/* Links and switches scroll when they don't fit; the end
                  group (slots + fold) never does, so a slot's drop-up menu
                  isn't clipped by the scroller. */}
              <div className='dtb-actions'>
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
              <div className='dtb-end'>
                <div className='dtb-slots'>
                  {slots.locale}
                  {slots.status}
                  {slots.end}
                </div>
                <button
                  type='button'
                  onClick={toggle}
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
