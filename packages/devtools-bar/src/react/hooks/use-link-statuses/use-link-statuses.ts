import { useEffect, useState } from 'react';

import {
  checkLink,
  isCheckableHref,
  type LinkStatus,
} from '../../utils/link-status';
import { unloggedFetch } from '../../utils/request-log';

/**
 * The status of each same-origin link, checked when the panel shows them.
 * Links to other sites are never requested and stay `unknown`.
 */
export function useLinkStatuses(
  hrefs: readonly string[]
): Record<string, LinkStatus> {
  const [statuses, setStatuses] = useState<Record<string, LinkStatus>>({});
  const key = hrefs.join('\n');

  useEffect(() => {
    let live = true;
    for (const href of hrefs) {
      if (!isCheckableHref(href, window.location.origin)) {
        continue;
      }
      setStatuses((current) => ({
        ...current,
        [href]: current[href] ?? 'checking',
      }));
      void checkLink(href, unloggedFetch).then((status) => {
        if (live) {
          setStatuses((current) => ({ ...current, [href]: status }));
        }
      });
    }
    return () => {
      live = false;
    };
    // `key` stands for the hrefs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return statuses;
}
