import { IconArrowRight, IconDownload, IconPlay, IconRotateCcw, IconSquare } from '../../../icons';

import { useRouteAutoplayState } from '../../../../hooks/use-route-autoplay-state';
import {
  startRouteAutoplay,
  stopRouteAutoplay,
} from '../../../../utils/route-autoplay';
import {
  buildRouteMapExport,
  downloadJson,
  ROUTE_COVERAGE_FILTERS,
} from '../../../../utils/route-coverage';
import {
  getRouteMapStorageError,
  resetRouteMap,
  setPendingRouteNavigation,
} from '../../../../utils/route-map';
import type { RouteMapControlsProps } from './route-map-controls.constants';

/**
 * Toolbar-row controls for the route map: X/Y coverage, "Next unvisited",
 * filter, export, and "Clear output" (restarts the test run).
 */
export const RouteMapControls = ({
  model,
  filter,
  onFilterChange,
}: RouteMapControlsProps) => {
  const { inventory, map, coverage, percent, nextUnvisited } = model;
  const autoplay = useRouteAutoplayState();

  const clearOutput = () => {
    if (window.confirm('Clear the route map and restart the test run?')) {
      resetRouteMap();
    }
  };

  const exportJson = () => {
    if (!map) {
      return;
    }
    const now = Date.now();
    const stamp = new Date(now).toISOString().slice(0, 19).replace(/:/g, '');
    downloadJson(
      `route-map-${stamp}.json`,
      buildRouteMapExport(map, coverage, now)
    );
  };

  return (
    <>
      {inventory.status === 'ready' ? (
        <>
          <span className='dtb-strong'>
            Routes{' '}
            <span className='dtb-bold'>
              {coverage.visited}/{coverage.total}
            </span>{' '}
            <span className='dtb-tone-faint'>({percent}%)</span>
          </span>
          <span
            className='dtb-progress'
            aria-hidden
          >
            <span
              className='dtb-progress__bar'
              style={{ width: `${percent}%` }}
            />
          </span>
          {autoplay.playing ? (
            <button
              type='button'
              onClick={stopRouteAutoplay}
              title='Stop after this page'
              className='dtb-pill dtb-pill--danger'
            >
              <IconSquare size={10} />
              Stop · {autoplay.attempted.length} opened
            </button>
          ) : (
            nextUnvisited && (
              <button
                type='button'
                onClick={startRouteAutoplay}
                title='Open every unvisited page in turn, waiting on each until its requests settle'
                className='dtb-pill dtb-pill--ok'
              >
                <IconPlay size={10} />
                Play
              </button>
            )
          )}
          {autoplay.playing ? (
            <span className='dtb-tone-dim'>
              waiting for the page to settle…
            </span>
          ) : nextUnvisited ? (
            <a
              href={nextUnvisited}
              onClick={() => setPendingRouteNavigation(nextUnvisited)}
              title={nextUnvisited}
              className='dtb-pill dtb-pill--ok'
            >
              Next unvisited
              <IconArrowRight size={12} />
            </a>
          ) : (
            <span className='dtb-tone-ok'>
              All pages visited
              {autoplay.finishedAt && ' (autoplay finished)'}
            </span>
          )}
          <span className='dtb-sep'>|</span>
          {ROUTE_COVERAGE_FILTERS.map((option) => (
            <button
              key={option.value}
              type='button'
              onClick={() => onFilterChange(option.value)}
              aria-pressed={filter === option.value}
              className='dtb-filter'
            >
              {option.label}
            </button>
          ))}
        </>
      ) : inventory.status === 'loading' ? (
        <span className='dtb-tone-faint'>Loading route inventory…</span>
      ) : (
        <span className='dtb-tone-error' title={inventory.reason}>
          Route inventory unavailable: {inventory.reason}
        </span>
      )}
      <span className='dtb-sep'>|</span>
      {map && (
        <span
          className='dtb-tone-faint'
          title={new Date(map.startedAt).toLocaleString([], { hour12: false })}
        >
          since{' '}
          {new Date(map.startedAt).toLocaleTimeString([], { hour12: false })}
        </span>
      )}
      {getRouteMapStorageError() && (
        <span className='dtb-tone-error'>localStorage full — not saving</span>
      )}
      <button
        type='button'
        onClick={exportJson}
        className='dtb-button'
      >
        <IconDownload size={12} />
        Export JSON
      </button>
      <button
        type='button'
        onClick={clearOutput}
        className='dtb-button dtb-tone-error'
      >
        <IconRotateCcw size={12} />
        Clear output
      </button>
    </>
  );
};
