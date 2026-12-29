import { IconChevronDown, IconChevronRight } from '../../../../../icons';

import { getDevtoolsBarConfig } from '../../../../../../utils/devtools-bar-config';
import {
  isLocaleCookieRedirect,
  routeHref,
} from '../../../../../../utils/route-coverage';
import { setPendingRouteNavigation } from '../../../../../../utils/route-map';
import {
  formatBytes,
  formatStatus,
  sizeClassName,
  statusClassName,
} from '../../../../request-logger.utils';
import type { RouteMapRowProps } from './route-map-row.constants';

/**
 * One route in the route map: visited marker, a link to open it (a full
 * page load, so its SSR requests are measured from scratch), totals, and —
 * expanded — every distinct request made for each concrete path under it.
 */
export const RouteMapRow = ({
  row,
  current,
  expanded,
  onToggle,
  inventoryReady,
}: RouteMapRowProps) => {
  const href = routeHref(row);
  const localeRedirect = isLocaleCookieRedirect(
    row,
    getDevtoolsBarConfig().localePrefixes
  );
  const redirectOnly = row.redirectsTo !== null && row.visits === 0;
  const marker = redirectOnly
    ? '↪'
    : row.visited
      ? '●'
      : row.paths.length
        ? '◐'
        : '○';
  const markerTitle = redirectOnly
    ? `Redirected to ${row.redirectsTo}`
    : row.visited
      ? 'Visited'
      : row.paths.length
        ? 'Only prefetched from another page'
        : 'Not visited yet';
  const expandable = row.paths.length > 0;

  return (
    <li className='dtb-route'>
      <div
        className={`dtb-route__head${current ? ' dtb-route__head--current' : ''}`}
      >
        <button
          type='button'
          onClick={onToggle}
          disabled={!expandable}
          aria-expanded={expandable ? expanded : undefined}
          aria-label={`Requests for ${row.key}`}
          className='dtb-route__expand'
        >
          {expandable &&
            (expanded ? (
              <IconChevronDown size={12} />
            ) : (
              <IconChevronRight size={12} />
            ))}
        </button>
        <span
          title={markerTitle}
          className={
            redirectOnly
              ? 'dtb-tone-warn'
              : row.visited
                ? 'dtb-tone-ok'
                : 'dtb-tone-faint'
          }
        >
          {marker}
        </span>
        <span
          className={`dtb-route__name ${row.visited ? 'dtb-strong' : 'dtb-tone-dim'}`}
        >
          {href ? (
            <a
              href={href}
              onClick={() => setPendingRouteNavigation(href)}
              title={
                row.kind === 'pattern' ? `Open ${href}` : `Open ${row.key}`
              }
              className='dtb-route__link'
            >
              {row.key}
            </a>
          ) : (
            <span title='Pattern route — open one real URL under it first (e.g. from the app) to get a link'>
              {row.key}
            </span>
          )}
          {row.kind === 'pattern' && (
            <span className='dtb-tag dtb-tone-faint'>pattern</span>
          )}
          {row.redirectsTo && (
            <span className='dtb-tag dtb-tone-warn'>
              ↪ redirects to {row.redirectsTo}
              {localeRedirect && (
                <span
                  className='dtb-tone-faint'
                  title='The NEXT_LOCALE cookie sends default-locale URLs to the remembered locale. Switch the language to EN to visit this route.'
                >
                  {' '}
                  (locale cookie — switch to EN to test)
                </span>
              )}
            </span>
          )}
          {row.aliases.length > 0 && (
            <span
              className='dtb-tag dtb-tone-faint'
              title='Same page, recorded under this route'
            >
              = {row.aliases.join(', ')}
            </span>
          )}
          {row.kind === 'unlisted' && inventoryReady && (
            <span className='dtb-tag dtb-tone-warn'>
              not in inventory
            </span>
          )}
          {current && (
            <span className='dtb-tag dtb-tone-info'>
              you are here
            </span>
          )}
        </span>
        {row.paths.length > 0 && (
          <button
            type='button'
            onClick={onToggle}
            className='dtb-button dtb-tone-dim'
          >
            {row.visits} visits · {row.uniqueRequests} req
            {row.totalCalls > row.uniqueRequests && (
              <span className='dtb-tone-warn'> ({row.totalCalls} calls)</span>
            )}{' '}
            ·{' '}
            <span className={sizeClassName(row.totalBytes || null)}>
              {formatBytes(row.totalBytes)}
            </span>
          </button>
        )}
      </div>

      {expanded && (
        <div className='dtb-route__body'>
          {row.paths.map((recorded) => (
            <div key={recorded.path} className='dtb-route__path'>
              {row.paths.length > 1 || recorded.path !== row.key ? (
                <div className='dtb-tone-dim'>
                  <a
                    href={recorded.path}
                    onClick={() => setPendingRouteNavigation(recorded.path)}
                    className='dtb-route__link'
                  >
                    {recorded.path}
                  </a>{' '}
                  <span className='dtb-tone-faint'>
                    ({recorded.visits} visits)
                  </span>
                </div>
              ) : null}
              {Object.values(recorded.requests).length === 0 ? (
                <div className='dtb-tone-faint'>No requests recorded.</div>
              ) : (
                <table className='dtb-table'>
                  <tbody>
                    {Object.values(recorded.requests)
                      .sort((a, b) => a.key.localeCompare(b.key))
                      .map((request) => (
                        <tr key={request.key}>
                          <td
                            className={`dtb-td-s dtb-src dtb-w-32 ${request.source === 'server' ? 'dtb-tone-info' : 'dtb-tone-faint'}`}
                          >
                            {request.source === 'server' ? 'srv' : 'web'}
                          </td>
                          <td className='dtb-td-s dtb-w-48 dtb-strong'>
                            {request.method}
                          </td>
                          <td
                            className={`dtb-td-s dtb-w-40 ${statusClassName(request.lastStatus)}`}
                          >
                            {formatStatus(request.lastStatus)}
                          </td>
                          <td className='dtb-td-s dtb-td--grow'>
                            {request.count > 1 && (
                              <span
                                className='dtb-badge dtb-tone-warn'
                                title='Calls across all visits'
                              >
                                ×{request.count}
                              </span>
                            )}
                            <span title={request.url}>{request.url}</span>
                            {request.graphql && (
                              <span className='dtb-aside dtb-tone-info'>
                                {request.graphql.type}{' '}
                                {request.graphql.name ?? 'anonymous'}
                                {request.graphql.maxErrors > 0 &&
                                  ` · ${request.graphql.maxErrors} errors`}
                              </span>
                            )}
                            {request.via && request.via !== recorded.path && (
                              <span className='dtb-aside'>
                                via {request.via}
                              </span>
                            )}
                          </td>
                          <td
                            className={`dtb-td-s dtb-w-72 dtb-td--num ${sizeClassName(request.sizeBytes)}`}
                          >
                            {formatBytes(request.sizeBytes)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </div>
          ))}
        </div>
      )}
    </li>
  );
};
