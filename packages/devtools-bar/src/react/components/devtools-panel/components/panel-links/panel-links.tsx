import { useLinkStatuses } from '../../../../hooks/use-link-statuses';
import { slugify } from '../../../../utils/display';
import {
  DEVTOOLS_BAR_TEST_IDS,
  type DevtoolsBarLink,
} from '../../../devtools-bar/devtools-bar.constants';
import { IconClose, IconExternal } from '../../../icons';

/**
 * The app's links, listed in the menu itself (no click to reach them).
 * Plain anchors: links cross into other `<html>` shells (/admin,
 * /api/docs) and route handlers, which client-side navigation can't do.
 * `autofocusFirst`: the first link takes focus when the panel opens.
 *
 * A link whose page this app doesn't have (HEAD answers 404/410) gets a red
 * ✕ and says so in its name and title: a link list shared between apps, or
 * a route that was removed, shows up here instead of on click.
 */
export const PanelLinks = ({
  links,
  autofocusFirst = false,
}: {
  links: readonly DevtoolsBarLink[];
  autofocusFirst?: boolean;
}) => {
  const statuses = useLinkStatuses(links.map((link) => link.href));
  return (
    <ul aria-label='Links' className='dtb-menu'>
      {links.map((link, index) => {
        const missing = statuses[link.href] === 'missing';
        return (
          <li key={link.href}>
            <a
              href={link.href}
              data-autofocus={autofocusFirst && index === 0 ? '' : undefined}
              data-missing={missing ? '' : undefined}
              title={missing ? 'Not found in this app (404)' : undefined}
              data-testid={DEVTOOLS_BAR_TEST_IDS.LINK(slugify(link.label))}
              className='dtb-menu__row'
              {...(link.newTab
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
            >
              <span className='dtb-menu__label'>
                {missing ? (
                  <IconClose size={12} className='dtb-tone-error' />
                ) : null}
                {link.label}
                {missing ? (
                  <span className='dtb-sr-only'> (not found in this app)</span>
                ) : null}
              </span>
              <span className='dtb-menu__detail'>
                {link.newTab ? <IconExternal size={10} /> : null}
                <span className='dtb-tone-faint'>{link.href}</span>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
};
