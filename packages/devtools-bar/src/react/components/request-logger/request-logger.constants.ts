/** The list's id, named by the API page's region. */
export const REQUEST_LOG_LIST_ID = 'dev-request-log';

/**
 * `routes` = the persisted route map, first and the default view;
 * `suggestions` = what its recorded requests suggest improving.
 */
export type RequestLoggerView = 'routes' | 'suggestions';

export const REQUEST_LOGGER_VIEWS: ReadonlyArray<{
  value: RequestLoggerView;
  label: string;
}> = [
  { value: 'routes', label: 'Route map' },
  { value: 'suggestions', label: 'Suggestions' },
];

/** Remembered across reloads (route-map testing is full-reload heavy). */
export type RequestLoggerPrefs = {
  view: RequestLoggerView;
};

export const DEFAULT_REQUEST_LOGGER_PREFS: RequestLoggerPrefs = {
  view: 'routes',
};
