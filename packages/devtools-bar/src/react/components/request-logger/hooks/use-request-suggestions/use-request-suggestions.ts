import { useMemo } from 'react';

import { useRequestLog } from '../../../../hooks/use-request-log';
import { useRouteMap } from '../../../../hooks/use-route-map';
import {
  type RequestSuggestion,
  suggestRequestImprovements,
} from '../../../../utils/request-suggestions';
import {
  createRouteMap,
  withLongestChains,
  withRequests,
} from '../../../../utils/route-map';
import type { RouteMap } from '../../../../utils/route-map/route-map.constants';

export type RequestSuggestionsModel = {
  suggestions: RequestSuggestion[];
  /** Routes the suggestions were drawn from. */
  routes: number;
  /** `run` = the route map's recorded run; `page` = this document's log. */
  basis: 'run' | 'page';
};

/** This document's requests folded like the route map does, unpersisted. */
const mapFromLog = (entries: Parameters<typeof withRequests>[1]): RouteMap =>
  withLongestChains(
    withRequests(createRouteMap(0), entries, new Set(), 0).map,
    entries
  );

/**
 * What the recorded requests suggest improving. Reads the route map's run,
 * which covers every route played through; with the route map off, this
 * document's request log instead.
 */
export function useRequestSuggestions(
  routeMap: boolean
): RequestSuggestionsModel {
  const run = useRouteMap();
  const log = useRequestLog();
  return useMemo(() => {
    const map = routeMap && run ? run : mapFromLog(log);
    return {
      suggestions: suggestRequestImprovements(map),
      routes: Object.keys(map.paths).length,
      basis: routeMap && run ? 'run' : 'page',
    };
  }, [routeMap, run, log]);
}
