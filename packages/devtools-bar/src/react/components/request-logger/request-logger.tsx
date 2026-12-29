'use client';

import { useEffect, useState } from 'react';

import { useRouteCoverage } from '../../hooks/use-route-coverage';
import type { RouteCoverageFilter } from '../../utils/route-coverage';
import { LiveRequestControls } from './components/live-request-controls';
import { LiveRequestList } from './components/live-request-list';
import { RouteMapControls } from './components/route-map-controls';
import { RouteMapList } from './components/route-map-list';
import { useLiveRequests } from './hooks/use-live-requests';
import {
  REQUEST_LOG_LIST_ID,
  REQUEST_LOGGER_VIEWS,
  type RequestLoggerPrefs,
  type RequestLogScope,
  type RequestLogSourceFilter,
} from './request-logger.constants';
import { readRequestLoggerPrefs, writeRequestLoggerPrefs } from './request-logger.utils';

/**
 * The API page of the panel. Two views —
 *
 *   - **Route map** (first, and the default): every visit and request folded
 *     into a run persisted in localStorage — X/Y routes visited and what
 *     each one requested.
 *   - **Live requests**: this document's browser `fetch`/XHR merged with the
 *     Node server's own outgoing requests (SSR fetches, API routes calling
 *     OpenAI/Stripe/…, via `@interdisciplinary/devtools-bar/node`'s
 *     `request-log.js`, when the app has it), with per-page totals and ×n
 *     flags on repeated calls. The only view when the route map is off.
 *
 * A controls row (view tabs, filters, totals, actions) over the view's list,
 * which scrolls inside the panel. Payload's local API and Mongo queries are
 * not HTTP and don't appear.
 *
 * Mounted only client-side (the panel exists only after a click), so reading
 * localStorage in the initializer is SSR-safe.
 */
export const RequestLogger = ({
  routeMap = true,
  serverLog = true,
}: {
  routeMap?: boolean;
  /** The app serves `/__dev/request-log`: show the Browser / Server filter. */
  serverLog?: boolean;
}) => {
  const [prefs, setPrefs] = useState<RequestLoggerPrefs>(readRequestLoggerPrefs);
  const [scope, setScope] = useState<RequestLogScope>('page');
  const [source, setSource] = useState<RequestLogSourceFilter>('all');
  const [routeFilter, setRouteFilter] = useState<RouteCoverageFilter>('all');

  const live = useLiveRequests(scope, source);
  const routes = useRouteCoverage(routeFilter, routeMap);

  useEffect(() => {
    writeRequestLoggerPrefs(prefs);
  }, [prefs]);

  // With the route map turned off by the host, only the live view exists.
  const view = routeMap ? prefs.view : 'live';
  const views = routeMap
    ? REQUEST_LOGGER_VIEWS
    : REQUEST_LOGGER_VIEWS.filter((v) => v.value === 'live');

  return (
    <div className='dtb-api'>
      <div className='dtb-api__tabs'>
        {views.length > 1
          ? views.map((option) => (
              <button
                key={option.value}
                type='button'
                onClick={() => setPrefs({ view: option.value })}
                aria-pressed={view === option.value}
                className='dtb-tab'
              >
                {option.label}
              </button>
            ))
          : null}
      </div>
      <div role='group' aria-label='API filters' className='dtb-api__controls'>
        {view === 'routes' ? (
          <RouteMapControls
            model={routes}
            filter={routeFilter}
            onFilterChange={setRouteFilter}
          />
        ) : (
          <LiveRequestControls
            sourceFilter={serverLog}
            scope={scope}
            onScopeChange={setScope}
            source={source}
            onSourceChange={setSource}
            pathname={live.pathname}
            visible={live.visible}
            summary={live.summary}
          />
        )}
      </div>
      <div
        id={REQUEST_LOG_LIST_ID}
        role='region'
        aria-label={view === 'routes' ? 'Route map' : 'Request log'}
        className='dtb-api__list'
      >
        {view === 'routes' ? (
          <RouteMapList model={routes} />
        ) : (
          <LiveRequestList
            visible={live.visible}
            duplicates={live.duplicates}
            scope={scope}
          />
        )}
      </div>
    </div>
  );
};
