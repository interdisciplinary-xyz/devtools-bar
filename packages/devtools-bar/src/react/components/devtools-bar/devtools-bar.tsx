'use client';

import { usePathname } from 'next/navigation';
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

import { DEFAULT_DEV_STORAGE_PREFIX } from '../../../protocol.js';
import { useRecordRouteVisit } from '../../hooks/use-record-route-visit';
import { useRequestLog } from '../../hooks/use-request-log';
import { useResolveRouteNavigation } from '../../hooks/use-resolve-route-navigation';
import { useRouteAutoplay } from '../../hooks/use-route-autoplay';
import { useRouteAutoplayState } from '../../hooks/use-route-autoplay-state';
import {
  configureDevtoolsBar,
  getDevtoolsBarConfig,
} from '../../utils/devtools-bar-config';
import { activeBreakpoint, visibleLinks } from '../../utils/display';
import { setGraphqlEndpoints } from '../../utils/graphql-operation';
import { isLocalHostname } from '../../utils/is-local-hostname';
import {
  type LauncherCorner,
  readCorner,
  writeCorner,
} from '../../utils/launcher-corner';
import {
  countFailedSince,
  startServerRequestLog,
} from '../../utils/request-log';
import {
  DevtoolsLauncher,
  type LauncherDragOffset,
} from '../devtools-launcher';
import {
  DevtoolsPanel,
  PanelHeader,
  PanelLinks,
  PanelMenu,
  type PanelMenuRow,
  type PanelPage,
  PanelSwitches,
} from '../devtools-panel';
import { RequestLogger } from '../request-logger';
import {
  DEFAULT_BREAKPOINTS,
  DEVTOOLS_BAR_TEST_IDS,
  DEVTOOLS_BAR_Z_INDEX,
  type DevtoolsBarProps,
} from './devtools-bar.constants';

const IS_DEVELOPMENT = process.env.NODE_ENV === 'development';

const NO_EXTRA_HOSTNAMES: readonly string[] = [];

const safeStorage = (): Storage | undefined => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
};

const PAGE_TITLES: Record<Exclude<PanelPage, 'menu'>, string> = {
  switches: 'Switches',
  api: 'API requests',
};

/**
 * The unified developer tools: a floating launcher in a corner of the
 * viewport (after Next's dev indicator) that opens a panel — a menu of
 * readouts, the app's links and host slots, drilling into Switches and
 * API requests.
 * It takes no layout: nothing on the page moves. ADR 0002.
 *
 * - The SERVER decides whether it may render at all (`shouldRenderDevtoolsBar`
 *   from `./next`); this component additionally renders only on a local
 *   hostname, resolved after mount so SSR and the first client render agree.
 * - Everything app-specific arrives as a prop or a pre-rendered slot; the host
 *   wraps it in an adapter that reads its own auth, brand and locale.
 */
export const DevtoolsBar = ({
  appId,
  brandLabel,
  links,
  storagePrefix = DEFAULT_DEV_STORAGE_PREFIX,
  user,
  locale,
  locales = [],
  defaultLocale = '',
  switches = [],
  slots = {},
  features = {},
  graphql,
  breakpoints = DEFAULT_BREAKPOINTS,
  shell = 'site',
  defaultCorner = 'bottom-right',
  zIndex = DEVTOOLS_BAR_Z_INDEX,
  reserveNextIndicator = IS_DEVELOPMENT,
  extraLocalHostnames = NO_EXTRA_HOSTNAMES,
}: DevtoolsBarProps) => {
  // First, before any hook or child reads storage keys / locale prefixes.
  configureDevtoolsBar({
    storagePrefix,
    locales,
    defaultLocale,
    nodeHalf: features.serverRequestLog ?? true,
  });
  setGraphqlEndpoints(graphql?.endpoints);

  const requestLoggerOn = features.requestLogger ?? IS_DEVELOPMENT;
  const serverLogOn = requestLoggerOn && (features.serverRequestLog ?? true);
  const routeMapOn = requestLoggerOn && (features.routeMap ?? true);
  const viewportOn = features.viewport ?? true;
  const pathnameOn = features.pathname ?? true;
  const userOn = (features.user ?? true) && user !== undefined;

  const pathname = usePathname();
  const [isLocal, setIsLocal] = useState(false);
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState<PanelPage>('menu');
  const [returnedFrom, setReturnedFrom] = useState<PanelPage | null>(null);
  const [corner, setCorner] = useState<LauncherCorner>(defaultCorner);
  const [drag, setDrag] = useState<LauncherDragOffset | null>(null);
  // Failures from here on count on the badge; moved on while the API page is seen.
  const [seenAt, setSeenAt] = useState(0);
  const [viewport, setViewport] = useState<{ w: number; h: number } | null>(
    null
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  // Before the early return: visits are recorded while the panel is closed too.
  useRecordRouteVisit(isLocal && routeMapOn);
  useResolveRouteNavigation(isLocal && routeMapOn);
  useRouteAutoplay(isLocal && routeMapOn);
  const autoplay = useRouteAutoplayState();
  const entries = useRequestLog();

  useEffect(() => {
    setIsLocal(isLocalHostname(window.location.hostname, extraLocalHostnames));
    setCorner(
      readCorner(
        safeStorage(),
        getDevtoolsBarConfig().storageKeys.local.LAUNCHER_CORNER,
        defaultCorner
      )
    );
    const update = () =>
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
    // The stored corner is read once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isLocal && serverLogOn) {
      startServerRequestLog();
    }
  }, [isLocal, serverLogOn]);

  // While the API page is on screen, what it shows counts as seen.
  useEffect(() => {
    if (open && page === 'api') {
      setSeenAt(Date.now());
    }
  }, [open, page, entries]);

  const close = useCallback((focusLauncher: boolean) => {
    setOpen(false);
    setPage('menu');
    setReturnedFrom(null);
    if (focusLauncher) {
      launcherRef.current?.focus();
    }
  }, []);

  const goTo = useCallback(
    (next: PanelPage) => {
      setReturnedFrom(next === 'menu' ? page : null);
      setPage(next);
    },
    [page]
  );

  if (!isLocal) {
    return null;
  }

  const moveTo = (next: LauncherCorner) => {
    setCorner(next);
    writeCorner(
      safeStorage(),
      getDevtoolsBarConfig().storageKeys.local.LAUNCHER_CORNER,
      next
    );
  };

  const failed = requestLoggerOn ? countFailedSince(entries, seenAt) : 0;
  const shownLinks = visibleLinks(links, IS_DEVELOPMENT);
  const hasSlots = Boolean(slots.locale || slots.status || slots.end);

  const rows: PanelMenuRow[] = [
    ...(switches.length > 0
      ? [
          {
            page: 'switches' as const,
            label: 'Switches',
            detail: switches.length,
          },
        ]
      : []),
    ...(requestLoggerOn
      ? [
          {
            page: 'api' as const,
            label: 'API requests',
            detail: failed > 0 ? `${failed} failed` : entries.length,
            tone: failed > 0 ? ('error' as const) : undefined,
          },
        ]
      : []),
  ];

  const title = [
    appId,
    brandLabel && brandLabel !== appId ? brandLabel : null,
    locale ?? null,
  ]
    .filter(Boolean)
    .join(' · ');

  const readouts = (
    <>
      {viewportOn && viewport ? (
        <div className='dtb-readout'>
          <span className='dtb-readout__label'>Viewport</span>
          <span>
            {viewport.w}×{viewport.h}{' '}
            <span className='dtb-tone-accent'>
              {activeBreakpoint(viewport.w, breakpoints)}
            </span>
          </span>
        </div>
      ) : null}
      {pathnameOn ? (
        <div className='dtb-readout'>
          <span className='dtb-readout__label'>Path</span>
          <span className='dtb-readout__value' title={pathname ?? ''}>
            {pathname}
          </span>
        </div>
      ) : null}
      {userOn ? (
        <div className='dtb-readout'>
          <span className='dtb-readout__label'>User</span>
          <span className='dtb-readout__value'>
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
        </div>
      ) : null}
    </>
  );

  const closeAndFocus = () => close(true);

  const style = {
    '--dtb-z': zIndex,
    '--dtb-offset': `${20 + (features.launcherOffset ?? 0)}px`,
    ...(drag ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : {}),
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      data-devtools-bar=''
      data-corner={corner}
      data-open={open}
      data-dragging={drag ? '' : undefined}
      data-shell={shell}
      data-reserve-next-indicator={reserveNextIndicator ? '' : undefined}
      data-testid={DEVTOOLS_BAR_TEST_IDS.ROOT}
      className='dtb-root'
      style={style}
    >
      <DevtoolsLauncher
        buttonRef={launcherRef}
        panelId={panelId}
        open={open}
        onToggle={() => (open ? close(false) : setOpen(true))}
        corner={corner}
        onCornerChange={moveTo}
        onDrag={setDrag}
        failed={failed}
        autoplayCount={autoplay.playing ? autoplay.attempted.length : null}
        testId={DEVTOOLS_BAR_TEST_IDS.TOGGLE}
      />
      {open ? (
        <DevtoolsPanel
          id={panelId}
          rootRef={rootRef}
          page={page}
          onPageChange={goTo}
          onClose={close}
          testId={DEVTOOLS_BAR_TEST_IDS.PANEL}
        >
          {page === 'menu' ? (
            <PanelMenu
              title={title}
              readouts={readouts}
              links={
                shownLinks.length > 0 ? (
                  <PanelLinks
                    links={shownLinks}
                    autofocusFirst={returnedFrom === null}
                  />
                ) : null
              }
              slots={
                hasSlots ? (
                  <>
                    {slots.locale}
                    {slots.status}
                    {slots.end}
                  </>
                ) : null
              }
              rows={rows}
              returnedFrom={returnedFrom}
              onOpen={goTo}
              onClose={closeAndFocus}
            />
          ) : (
            <>
              <PanelHeader
                title={PAGE_TITLES[page]}
                onBack={() => goTo('menu')}
                onClose={closeAndFocus}
              />
              {page === 'switches' ? (
                <PanelSwitches switches={switches} />
              ) : null}
              {page === 'api' ? <RequestLogger routeMap={routeMapOn} /> : null}
            </>
          )}
        </DevtoolsPanel>
      ) : null}
    </div>
  );
};
