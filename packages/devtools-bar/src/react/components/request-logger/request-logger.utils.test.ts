import { describe, expect, it } from 'vitest';

import type { RequestLogEntry } from '../../utils/request-log';
import { DEFAULT_REQUEST_LOGGER_PREFS, REQUEST_LOGGER_VIEWS } from './request-logger.constants';
import {
  formatBytes,
  formatStatus,
  isErrorStatus,
  sizeClassName,
  statusClassName,
} from './request-logger.utils';

const entry = (overrides: Partial<RequestLogEntry>): RequestLogEntry => ({
  id: 'b1',
  source: 'browser',
  method: 'GET',
  url: '/api/health',
  page: '/',
  via: null,
  status: 200,
  startedAt: 0,
  durationMs: 5,
  sizeBytes: 100,
  ...overrides,
});

describe('request-logger utils', () => {
  it('treats 4xx, 5xx and network failures as errors', () => {
    expect(isErrorStatus(404)).toBe(true);
    expect(isErrorStatus(500)).toBe(true);
    expect(isErrorStatus('failed')).toBe(true);
    expect(isErrorStatus(200)).toBe(false);
    expect(isErrorStatus(302)).toBe(false);
    expect(isErrorStatus('pending')).toBe(false);
  });

  it('formats statuses, sizes and their colours', () => {
    expect(formatStatus('pending')).toBe('…');
    expect(formatStatus('failed')).toBe('ERR');
    expect(formatStatus(201)).toBe('201');
    expect(statusClassName(503)).toBe('dtb-tone-error');
    expect(statusClassName(304)).toBe('dtb-tone-warn');
    expect(statusClassName(200)).toBe('dtb-tone-ok');
    expect(formatBytes(null)).toBe('?');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(3 * 1024 * 1024)).toBe('3.00 MB');
    expect(sizeClassName(150 * 1024)).toBe('dtb-tone-error');
    expect(sizeClassName(30 * 1024)).toBe('dtb-tone-warn');
  });
});

describe('the API page view', () => {
  it('lists the route map first, then suggestions, and opens on the route map', () => {
    expect(REQUEST_LOGGER_VIEWS.map((view) => view.value)).toEqual(['routes', 'suggestions']);
    expect(DEFAULT_REQUEST_LOGGER_PREFS.view).toBe('routes');
  });
});
