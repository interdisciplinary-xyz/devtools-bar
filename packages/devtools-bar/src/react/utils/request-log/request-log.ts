import { DEV_REQUEST_LOG_PATH } from '../../../protocol.js';
import {
  countGraphqlErrors,
  type GraphqlOperation,
  isGraphqlUrl,
  parseGraphqlRequest,
} from '../graphql-operation';
import { isDevToolingEnabled } from '../is-dev-tooling-enabled';
import { shouldLogRequest } from '../should-log-request';
import {
  EMPTY_REQUEST_LOG,
  REQUEST_LOG_GLOBAL_KEY,
  REQUEST_LOG_LIMIT,
  type RequestLogEntry,
  type RequestLogState,
  SERVER_REQUEST_LOG_POLL_MS,
  type ServerRequestLogResponse,
} from './request-log.constants';

const getState = (): RequestLogState => {
  const holder = window as unknown as Record<symbol, RequestLogState>;
  holder[REQUEST_LOG_GLOBAL_KEY] ??= {
    entries: EMPTY_REQUEST_LOG,
    listeners: new Set(),
    nextId: 1,
    installed: false,
  };
  return holder[REQUEST_LOG_GLOBAL_KEY];
};

// Deferred: a request can start during another component's render, and
// notifying useSyncExternalStore subscribers synchronously there would
// trigger React's "update while rendering a different component" warning.
const emit = (state: RequestLogState) => {
  queueMicrotask(() => {
    state.listeners.forEach((listener) => listener());
  });
};

const setEntries = (
  state: RequestLogState,
  entries: readonly RequestLogEntry[]
) => {
  state.entries = entries.slice(-REQUEST_LOG_LIMIT);
  emit(state);
};

const toUrl = (raw: string): URL | null => {
  try {
    return new URL(raw, window.location.href);
  } catch {
    return null;
  }
};

const displayUrl = (url: URL) =>
  url.origin === window.location.origin
    ? `${url.pathname}${url.search}`
    : `${url.host}${url.pathname}${url.search}`;

type Handle = { id: string; t0: number };

const startEntry = (
  method: string,
  url: URL,
  graphql?: GraphqlOperation | null
): Handle => {
  const state = getState();
  const entry: RequestLogEntry = {
    id: `b${state.nextId++}`,
    source: 'browser',
    method: method.toUpperCase(),
    // A GraphQL GET carries the whole query in its search: the operation
    // names the request instead.
    url: graphql ? displayUrl(new URL(url.pathname, url)) : displayUrl(url),
    page: window.location.pathname,
    via: null,
    status: 'pending',
    startedAt: Date.now(),
    durationMs: null,
    sizeBytes: null,
    ...(graphql ? { graphql } : {}),
  };
  setEntries(state, [...state.entries, entry]);
  return { id: entry.id, t0: performance.now() };
};

const updateEntry = (id: string, patch: Partial<RequestLogEntry>) => {
  const state = getState();
  setEntries(
    state,
    state.entries.map((entry) =>
      entry.id === id ? { ...entry, ...patch } : entry
    )
  );
};

const finishEntry = (
  { id, t0 }: Handle,
  patch: Pick<RequestLogEntry, 'status'> & Partial<RequestLogEntry>
) => {
  updateEntry(id, { ...patch, durationMs: Math.round(performance.now() - t0) });
};

/** Bodies that never end, or end only when the app stops reading: not measured. */
const STREAMING_TYPE =
  /text\/event-stream|ndjson|stream\+json|x-mixed-replace/i;
/** Past this many bytes, or this long, the clone is cancelled and the size left unknown. */
export const MEASURE_CAP_BYTES = 8 * 1024 * 1024;
export const MEASURE_TIMEOUT_MS = 30_000;

/**
 * Read a clone of the body, up to the cap and the time limit. A clone keeps
 * the source flowing (a tee), so reading it to the end would buffer an
 * endless stream and keep downloading after the app cancelled its own copy.
 */
export async function readCappedClone(
  response: Response,
  { capBytes = MEASURE_CAP_BYTES, timeoutMs = MEASURE_TIMEOUT_MS } = {}
): Promise<Uint8Array | null> {
  const reader = response.clone().body?.getReader();
  if (!reader) {
    return new Uint8Array();
  }
  let stopped = false;
  const stop = () => {
    stopped = true;
    reader.cancel().catch(() => {});
  };
  const timer = setTimeout(stop, timeoutMs);
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done || stopped) {
        break;
      }
      total += value.byteLength;
      if (total > capBytes) {
        stop();
        break;
      }
      chunks.push(value);
    }
  } finally {
    clearTimeout(timer);
  }
  if (stopped) {
    return null;
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

/** Measure a fetch response body without consuming it. */
const measureFetchBody = (id: string, response: Response, graphql: boolean) => {
  if (STREAMING_TYPE.test(response.headers.get('content-type') ?? '')) {
    return;
  }
  updateEntry(id, { measuring: true });
  readCappedClone(response)
    .then((body) =>
      updateEntry(
        id,
        body
          ? {
              sizeBytes: body.byteLength,
              measuring: false,
              ...(graphql
                ? {
                    graphqlErrors: countGraphqlErrors(
                      new TextDecoder().decode(body)
                    ),
                  }
                : {}),
            }
          : { measuring: false }
      )
    )
    .catch(() => {
      // Aborted / opaque — size stays unknown.
      updateEntry(id, { measuring: false });
    });
};

/** The GraphQL operation a fetch sends, when its body is a string. */
const fetchGraphql = (
  url: URL,
  init: RequestInit | undefined
): GraphqlOperation | null => {
  if (!isGraphqlUrl(url)) {
    return null;
  }
  const body = init?.body;
  return parseGraphqlRequest(typeof body === 'string' ? body : null, url);
};

const xhrResponseText = (xhr: XMLHttpRequest): string => {
  try {
    if (xhr.responseType === '' || xhr.responseType === 'text') {
      return xhr.responseText;
    }
    if (xhr.responseType === 'json') {
      return JSON.stringify(xhr.response);
    }
  } catch {
    // Unreadable: no errors counted.
  }
  return '';
};

const measureXhrBody = (xhr: XMLHttpRequest): number | null => {
  try {
    const { response } = xhr;
    if (response instanceof ArrayBuffer) {
      return response.byteLength;
    }
    if (response instanceof Blob) {
      return response.size;
    }
    if (typeof response === 'string') {
      return new Blob([response]).size;
    }
    if (response != null) {
      return new Blob([JSON.stringify(response)]).size;
    }
  } catch {
    // Unreadable response type — size stays unknown.
  }
  return null;
};

const patchFetch = (originalFetch: typeof window.fetch) => {
  window.fetch = async (input, init) => {
    const rawUrl =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    const url = toUrl(rawUrl);
    if (!url || !shouldLogRequest(url)) {
      return originalFetch(input, init);
    }
    const method =
      init?.method ?? (input instanceof Request ? input.method : 'GET');
    const graphql = fetchGraphql(url, init);
    const handle = startEntry(method, url, graphql);
    // A `Request` carries its body inside: read a copy, off the request's path.
    if (
      !graphql &&
      isGraphqlUrl(url) &&
      input instanceof Request &&
      !init?.body
    ) {
      input
        .clone()
        .text()
        .then((body) => {
          const operation = parseGraphqlRequest(body || null, url);
          if (operation) updateEntry(handle.id, { graphql: operation });
        })
        .catch(() => {});
    }
    try {
      const response = await originalFetch(input, init);
      finishEntry(handle, { status: response.status });
      measureFetchBody(handle.id, response, isGraphqlUrl(url));
      return response;
    } catch (error) {
      finishEntry(handle, { status: 'failed' });
      throw error;
    }
  };
};

const patchXhr = () => {
  const proto = XMLHttpRequest.prototype;
  const originalOpen = proto.open;
  const originalSend = proto.send;
  const pending = new WeakMap<XMLHttpRequest, { method: string; url: URL }>();

  proto.open = function (
    this: XMLHttpRequest,
    ...args: Parameters<XMLHttpRequest['open']>
  ) {
    const [method, rawUrl] = args;
    const url = toUrl(String(rawUrl));
    if (url && shouldLogRequest(url)) {
      pending.set(this, { method, url });
    } else {
      pending.delete(this);
    }
    return Reflect.apply(originalOpen, this, args);
  } as XMLHttpRequest['open'];

  proto.send = function (
    this: XMLHttpRequest,
    ...args: Parameters<XMLHttpRequest['send']>
  ) {
    const meta = pending.get(this);
    if (meta) {
      const graphql = isGraphqlUrl(meta.url)
        ? parseGraphqlRequest(
            typeof args[0] === 'string' ? args[0] : null,
            meta.url
          )
        : null;
      const handle = startEntry(meta.method, meta.url, graphql);
      this.addEventListener(
        'loadend',
        () =>
          finishEntry(handle, {
            status: this.status || 'failed',
            sizeBytes: measureXhrBody(this),
            ...(graphql
              ? { graphqlErrors: countGraphqlErrors(xhrResponseText(this)) }
              : {}),
          }),
        { once: true }
      );
    }
    return Reflect.apply(originalSend, this, args);
  };
};

/**
 * Poll the dev server for its own outgoing requests and merge them in.
 * Uses the UNPATCHED fetch so the poll never logs itself. Starts from this
 * document's navigation time, so the SSR requests that produced the current
 * page are included but earlier page loads are not. Stops for good on a
 * non-OK answer (e.g. `next dev` without the custom server.js).
 */
const pollServerLog = (originalFetch: typeof window.fetch) => {
  const after = Math.floor(performance.timeOrigin) - 1000;
  let since = 0;

  const tick = async () => {
    let body: ServerRequestLogResponse;
    try {
      const response = await originalFetch(
        `${DEV_REQUEST_LOG_PATH}?after=${after}&since=${since}`,
        { cache: 'no-store' }
      );
      if (!response.ok) {
        return;
      }
      body = (await response.json()) as ServerRequestLogResponse;
    } catch {
      // Dev server restarting — try again next tick.
      setTimeout(tick, SERVER_REQUEST_LOG_POLL_MS);
      return;
    }

    if (body.entries.length > 0) {
      const state = getState();
      const incoming = new Map(
        body.entries.map((entry) => [
          `s${entry.id}`,
          { ...entry, id: `s${entry.id}`, source: 'server' as const },
        ])
      );
      const merged = state.entries.map((entry) => {
        const update = incoming.get(entry.id);
        if (update) {
          incoming.delete(entry.id);
          return update;
        }
        return entry;
      });
      setEntries(state, [...merged, ...incoming.values()]);
    }

    // Re-request still-pending entries until they settle.
    const firstPending = body.entries.find((e) => e.status === 'pending');
    since = firstPending ? firstPending.id - 1 : body.lastId;
    setTimeout(tick, SERVER_REQUEST_LOG_POLL_MS);
  };

  void tick();
};

/**
 * Patch `fetch` + `XMLHttpRequest` to record browser requests (the server's
 * own come from `startServerRequestLog`). Idempotent, and a no-op
 * outside `NODE_ENV=development` on a local hostname, so it can be called
 * unconditionally at module load (which is the point: it must be installed
 * before the page's own effects fire their first requests).
 */
export function installRequestLog(): void {
  if (!isDevToolingEnabled()) {
    return;
  }
  const state = getState();
  if (state.installed) {
    return;
  }
  state.installed = true;
  const originalFetch = window.fetch.bind(window);
  state.originalFetch = originalFetch;
  patchFetch(originalFetch);
  patchXhr();
}

/**
 * Start polling the dev server for its own outgoing requests. Separate from
 * `installRequestLog` so an app without the node half (plain `next dev`, no
 * custom `server.js`) never asks for `/__dev/request-log` at all: the bar
 * calls this only when `features.serverRequestLog` is on. Starting late
 * loses nothing: the poll asks for everything since this document loaded.
 * Idempotent; a no-op until `installRequestLog` has run.
 */
export function startServerRequestLog(): void {
  const state = getState();
  if (!state.originalFetch || state.serverPolling) {
    return;
  }
  state.serverPolling = true;
  pollServerLog(state.originalFetch);
}

export function subscribeRequestLog(listener: () => void): () => void {
  const { listeners } = getState();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getRequestLogSnapshot = (): readonly RequestLogEntry[] =>
  getState().entries;

export const getRequestLogServerSnapshot = (): readonly RequestLogEntry[] =>
  EMPTY_REQUEST_LOG;

/** Clears the view. Server entries already fetched are not re-sent. */
export function clearRequestLog(): void {
  setEntries(getState(), EMPTY_REQUEST_LOG);
}

/**
 * Requests that failed (4xx/5xx, or no response at all) and started at or
 * after `sinceMs`: the launcher's badge. `sinceMs` is when the developer last
 * opened the API page, so the count is "failures you haven't looked at".
 */
export const countFailedSince = (
  entries: readonly RequestLogEntry[],
  sinceMs: number
): number =>
  entries.filter(
    (entry) =>
      entry.startedAt >= sinceMs &&
      (entry.status === 'failed' ||
        (typeof entry.status === 'number' && entry.status >= 400))
  ).length;

/**
 * `fetch` that the request log does not record: the dev tooling's own
 * requests (link checks) must not show up in it or on the failure badge.
 */
export const unloggedFetch: typeof window.fetch = (input, init) => {
  const original = getState().originalFetch ?? window.fetch.bind(window);
  return original(input, init);
};
