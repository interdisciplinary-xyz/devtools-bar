'use client';

import { useEffect, useState } from 'react';

import { useRouteCoverage } from '../../hooks/use-route-coverage';
import { IconActivity, IconChevronDown, IconChevronUp } from '../icons';
import type { RouteCoverageFilter } from '../../utils/route-coverage';
import { LiveRequestControls } from './components/live-request-controls';
import { LiveRequestList } from './components/live-request-list';
import { RouteMapControls } from './components/route-map-controls';
import { RouteMapList } from './components/route-map-list';
import { useLiveRequests } from './hooks/use-live-requests';
import {
  REQUEST_LOGGER_VIEWS,
  type RequestLoggerPrefs,
  type RequestLogScope,
  type RequestLogSourceFilter,
} from './request-logger.constants';
import {
  readRequestLoggerPrefs,
  writeRequestLoggerPrefs,
} from './request-logger.utils';

/**
 * The dev toolbar's second row: the API logger. Two views —
 *
 *   - **Live requests**: this document's browser `fetch`/XHR merged with the
 *     Node server's own outgoing requests (SSR fetches, API routes calling
 *     OpenAI/Stripe/…, via `@interdisciplinary/devtools-bar/node`'s `request-log.js`), with per-page
 *     totals and ×n flags on repeated calls.
 *   - **Route map**: every visit and request folded into a run persisted in
 *     localStorage — X/Y routes visited and what each one requested.
 *
 * The row carries the view's filters, totals and actions; the chevron opens
 * its detailed list above the toolbar. Payload's local API and Mongo
 * queries are not HTTP and don't appear.
 *
 * Mounted only client-side (DevtoolsBar renders nothing until it has checked
 * the hostname), so reading localStorage in the initializer is SSR-safe.
 */
export const RequestLogger = ({ routeMap = true }: { routeMap?: boolean }) => {
  const [prefs, setPrefs] = useState<RequestLoggerPrefs>(
    readRequestLoggerPrefs
  );
  const [scope, setScope] = useState<RequestLogScope>('page');
  const [source, setSource] = useState<RequestLogSourceFilter>('all');
  const [routeFilter, setRouteFilter] = useState<RouteCoverageFilter>('all');

  const live = useLiveRequests(scope, source);
  const routes = useRouteCoverage(routeFilter);

  useEffect(() => {
    writeRequestLoggerPrefs(prefs);
  }, [prefs]);

  // With the route map turned off by the host, only the live view exists.
  const view = routeMap ? prefs.view : 'live';
  const { listOpen } = prefs;
  const views = routeMap
    ? REQUEST_LOGGER_VIEWS
    : REQUEST_LOGGER_VIEWS.filter((v) => v.value === 'live');

  return (
    <>
      <div
        role='group'
        aria-label='API logger'
        className='dtb-row dtb-row--logger'
      >
        <span className='dtb-label'>
          <IconActivity />
          API
        </span>
        {views.map((option) => (
          <button
            key={option.value}
            type='button'
            onClick={() =>
              // The route map IS its list — open it with the tab.
              setPrefs((p) => ({
                view: option.value,
                listOpen: option.value === 'routes' ? true : p.listOpen,
              }))
            }
            aria-pressed={view === option.value}
            className='dtb-tab'
          >
            {option.label}
          </button>
        ))}
        <span className='dtb-sep'>|</span>

        <div className='dtb-info'>
          {view === 'routes' ? (
            <RouteMapControls
              model={routes}
              filter={routeFilter}
              onFilterChange={setRouteFilter}
            />
          ) : (
            <LiveRequestControls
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

        <button
          type='button'
          onClick={() => setPrefs((p) => ({ ...p, listOpen: !p.listOpen }))}
          aria-expanded={listOpen}
          aria-controls='dev-request-log'
          className='dtb-button'
        >
          {listOpen ? <IconChevronDown size={14} /> : <IconChevronUp size={14} />}
          {listOpen ? 'Hide list' : 'Show list'}
        </button>
      </div>

      {listOpen && (
        <div
          id='dev-request-log'
          role='region'
          aria-label={view === 'routes' ? 'Route map' : 'Request log'}
          className='dtb-panel'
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
      )}
    </>
  );
};
