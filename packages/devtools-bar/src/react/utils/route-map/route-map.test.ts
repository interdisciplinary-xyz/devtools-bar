// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { configureDevtoolsBar } from '../devtools-bar-config';
import { ROUTE_MAP_GLOBAL_KEY } from './route-map.constants';
import { getRouteMapSnapshot, recordRouteVisit } from './route-map';
import { createRouteMap, withVisit } from './route-map.utils';

const configure = (storagePrefix: string) =>
  configureDevtoolsBar({ storagePrefix, locales: [], defaultLocale: 'en' });

describe('route map: the host storage prefix', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    delete (window as unknown as Record<symbol, unknown>)[ROUTE_MAP_GLOBAL_KEY];
    configure('dev_');
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('reloads the run from the prefixed key once the host configures it', () => {
    const stored = withVisit(createRouteMap(1), '/about', 2);
    localStorage.setItem('host_dev_route_map', JSON.stringify(stored));

    // Module load reads before DevtoolsBar has rendered: the default key.
    expect(getRouteMapSnapshot().paths['/about']).toBeUndefined();

    configure('host_');
    expect(getRouteMapSnapshot().paths['/about']?.visits).toBe(1);

    recordRouteVisit('/about');
    vi.runAllTimers();
    const saved = JSON.parse(
      localStorage.getItem('host_dev_route_map') ?? '{}',
    );
    expect(saved.paths['/about'].visits).toBe(2);
    expect(localStorage.getItem('dev_dev_route_map')).toBeNull();
  });

  it('does not save a run loaded under the default key into the host key', () => {
    recordRouteVisit('/early');
    configure('host_');
    vi.runAllTimers();
    expect(localStorage.getItem('dev_dev_route_map')).toBeNull();
    expect(localStorage.getItem('host_dev_route_map')).toBeNull();
  });
});
