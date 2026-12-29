'use client';

import { useEffect, useState } from 'react';

import { useRouteCoverage } from '../../hooks/use-route-coverage';
import type { RouteCoverageFilter } from '../../utils/route-coverage';
import { RouteMapControls } from './components/route-map-controls';
import { RouteMapList } from './components/route-map-list';
import { SuggestionList } from './components/suggestion-list';
import { useRequestSuggestions } from './hooks/use-request-suggestions';
import {
  REQUEST_LOG_LIST_ID,
  REQUEST_LOGGER_VIEWS,
  type RequestLoggerPrefs,
} from './request-logger.constants';
import {
  readRequestLoggerPrefs,
  writeRequestLoggerPrefs,
} from './request-logger.utils';

/**
 * The API page of the panel. Two views —
 *
 *   - **Route map** (first, and the default): every visit and request folded
 *     into a run persisted in localStorage — X/Y routes visited and what
 *     each one requested, played through one route at a time by autoplay.
 *   - **Suggestions**: what those requests suggest improving, worst first —
 *     failing requests, N+1 series, waterfalls, duplicates, heavy and slow
 *     responses — each with the route, the requests and the fix.
 *
 * With the route map off, only Suggestions, drawn from this document's
 * request log. Payload's local API and Mongo queries are not HTTP and don't
 * appear.
 *
 * Mounted only client-side (the panel exists only after a click), so reading
 * localStorage in the initializer is SSR-safe.
 */
export const RequestLogger = ({ routeMap = true }: { routeMap?: boolean }) => {
  const [prefs, setPrefs] = useState<RequestLoggerPrefs>(
    readRequestLoggerPrefs
  );
  const [routeFilter, setRouteFilter] = useState<RouteCoverageFilter>('all');

  const routes = useRouteCoverage(routeFilter, routeMap);
  const suggestions = useRequestSuggestions(routeMap);

  useEffect(() => {
    writeRequestLoggerPrefs(prefs);
  }, [prefs]);

  const view = routeMap ? prefs.view : 'suggestions';
  const count = suggestions.suggestions.length;

  return (
    <div className='dtb-api'>
      {routeMap ? (
        <div className='dtb-api__tabs'>
          {REQUEST_LOGGER_VIEWS.map((option) => (
            <button
              key={option.value}
              type='button'
              onClick={() => setPrefs({ view: option.value })}
              aria-pressed={view === option.value}
              className='dtb-tab'
            >
              {option.label}
              {option.value === 'suggestions' && count > 0 ? (
                <span className='dtb-tab__count'>{count}</span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
      {view === 'routes' ? (
        <div
          role='group'
          aria-label='Route map controls'
          className='dtb-api__controls'
        >
          <RouteMapControls
            model={routes}
            filter={routeFilter}
            onFilterChange={setRouteFilter}
          />
        </div>
      ) : (
        <p className='dtb-api__controls dtb-tone-dim'>
          {count === 0
            ? 'No suggestions'
            : `${count} ${count === 1 ? 'suggestion' : 'suggestions'}`}
          {' · from '}
          {suggestions.basis === 'run'
            ? `${suggestions.routes} recorded ${suggestions.routes === 1 ? 'route' : 'routes'}`
            : 'this page’s requests'}
        </p>
      )}
      <div
        id={REQUEST_LOG_LIST_ID}
        role='region'
        aria-label={view === 'routes' ? 'Route map' : 'Suggestions'}
        className='dtb-api__list'
      >
        {view === 'routes' ? (
          <RouteMapList model={routes} />
        ) : (
          <SuggestionList model={suggestions} />
        )}
      </div>
    </div>
  );
};
