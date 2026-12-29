/** The list's id, named by the API page's region. */
export const REQUEST_LOG_LIST_ID = 'dev-request-log';

/**
 * `routes` = the persisted route map, first and the default view;
 * `live` = this document's request log.
 */
export type RequestLoggerView = 'live' | 'routes';

export const REQUEST_LOGGER_VIEWS: ReadonlyArray<{
  value: RequestLoggerView;
  label: string;
}> = [
  { value: 'routes', label: 'Route map' },
  { value: 'live', label: 'Live requests' },
];

/** `page` = only requests caused by the current pathname; `all` = session-wide. */
export type RequestLogScope = 'page' | 'all';

export type RequestLogSourceFilter = 'all' | 'browser' | 'server';

export type RequestLogSummary = {
  count: number;
  errors: number;
  /** Requests beyond the first for each identical method + URL + source. */
  duplicates: number;
  /** Sum of known response sizes. */
  totalBytes: number;
  /** Requests whose size could not be determined (not counted in `totalBytes`). */
  unknownSize: number;
  slowestMs: number | null;
};

export const REQUEST_LOG_SCOPES: ReadonlyArray<{
  value: RequestLogScope;
  label: string;
}> = [
  { value: 'page', label: 'This page' },
  { value: 'all', label: 'All pages' },
];

export const REQUEST_LOG_SOURCE_FILTERS: ReadonlyArray<{
  value: RequestLogSourceFilter;
  label: string;
}> = [
  { value: 'all', label: 'All' },
  { value: 'browser', label: 'Browser' },
  { value: 'server', label: 'Server' },
];

/** Remembered across reloads (route-map testing is full-reload heavy). */
export type RequestLoggerPrefs = {
  view: RequestLoggerView;
};

export const DEFAULT_REQUEST_LOGGER_PREFS: RequestLoggerPrefs = {
  view: 'routes',
};
