import { getDevtoolsBarConfig } from '../../utils/devtools-bar-config';
import type { RequestLogStatus } from '../../utils/request-log';
import {
  DEFAULT_REQUEST_LOGGER_PREFS,
  type RequestLoggerPrefs,
} from './request-logger.constants';

export const isErrorStatus = (status: RequestLogStatus): boolean =>
  status === 'failed' || (typeof status === 'number' && status >= 400);

export const statusClassName = (status: RequestLogStatus): string => {
  if (status === 'pending') {
    return 'dtb-tone-faint';
  }
  if (isErrorStatus(status)) {
    return 'dtb-tone-error';
  }
  if (typeof status === 'number' && status >= 300) {
    return 'dtb-tone-warn';
  }
  return 'dtb-tone-ok';
};

/** Flags payloads worth a second look when optimising. */
export const sizeClassName = (sizeBytes: number | null): string => {
  if (sizeBytes === null) {
    return 'dtb-tone-faint';
  }
  if (sizeBytes >= 100 * 1024) {
    return 'dtb-tone-error';
  }
  if (sizeBytes >= 20 * 1024) {
    return 'dtb-tone-warn';
  }
  return 'dtb-tone-dim';
};

export const formatStatus = (status: RequestLogStatus): string =>
  status === 'pending' ? '…' : status === 'failed' ? 'ERR' : String(status);

export const formatBytes = (bytes: number | null): string => {
  if (bytes === null) {
    return '?';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const readRequestLoggerPrefs = (): RequestLoggerPrefs => {
  try {
    const raw = localStorage.getItem(
      getDevtoolsBarConfig().storageKeys.local.TOOLBAR_LOGGER
    );
    const parsed = raw ? (JSON.parse(raw) as Partial<RequestLoggerPrefs>) : {};
    return {
      view:
        parsed.view === 'routes' || parsed.view === 'suggestions'
          ? parsed.view
          : DEFAULT_REQUEST_LOGGER_PREFS.view,
    };
  } catch {
    return DEFAULT_REQUEST_LOGGER_PREFS;
  }
};

export const writeRequestLoggerPrefs = (prefs: RequestLoggerPrefs): void => {
  try {
    localStorage.setItem(
      getDevtoolsBarConfig().storageKeys.local.TOOLBAR_LOGGER,
      JSON.stringify(prefs)
    );
  } catch {
    // Blocked storage — prefs just won't persist.
  }
};
