import {
  duplicateKey,
  formatBytes,
  formatClock,
  formatDuration,
  formatStatus,
  sizeClassName,
  statusClassName,
} from '../../request-logger.utils';
import type { LiveRequestListProps } from './live-request-list.constants';

/** The live log's request table, newest first. */
export const LiveRequestList = ({
  visible,
  duplicates,
  scope,
}: LiveRequestListProps) => {
  if (visible.length === 0) {
    return (
      <p className='dtb-empty'>
        No requests recorded{scope === 'page' ? ' for this page' : ''} yet.
      </p>
    );
  }

  return (
    <table className='dtb-table'>
      <tbody>
        {[...visible].reverse().map((entry) => {
          const repeats = duplicates.get(duplicateKey(entry)) ?? 1;
          return (
            <tr
              key={entry.id}
              className='dtb-tr'
            >
              <td className='dtb-td dtb-td--first dtb-tone-faint'>
                {formatClock(entry.startedAt)}
              </td>
              <td
                className={`dtb-td dtb-src ${entry.source === 'server' ? 'dtb-tone-info' : 'dtb-tone-faint'}`}
              >
                {entry.source === 'server' ? 'srv' : 'web'}
              </td>
              <td className='dtb-td dtb-strong'>
                {entry.method}
              </td>
              <td
                className={`dtb-td ${statusClassName(entry.status)}`}
              >
                {formatStatus(entry.status)}
              </td>
              <td className='dtb-td dtb-td--grow'>
                {repeats > 1 && (
                  <span
                    className='dtb-badge dtb-badge--warn'
                    title='Same request made more than once'
                  >
                    ×{repeats}
                  </span>
                )}
                <span title={entry.url}>{entry.url}</span>
                {entry.via && entry.via !== entry.page && (
                  <span className='dtb-aside'>
                    via {entry.via}
                  </span>
                )}
                {scope === 'all' && (
                  <span className='dtb-aside'>
                    ← {entry.page ?? 'background'}
                  </span>
                )}
              </td>
              <td
                className={`dtb-td dtb-td--num ${sizeClassName(entry.sizeBytes)}`}
              >
                {formatBytes(entry.sizeBytes)}
              </td>
              <td className='dtb-td dtb-td--num dtb-td--last dtb-tone-faint'>
                {formatDuration(entry.durationMs)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};
