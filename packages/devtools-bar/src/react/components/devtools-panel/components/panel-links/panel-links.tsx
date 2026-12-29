import { slugify } from '../../../../utils/display';
import { DEVTOOLS_BAR_TEST_IDS, type DevtoolsBarLink } from '../../../devtools-bar/devtools-bar.constants';
import { IconExternal } from '../../../icons';

/**
 * The app's links, listed in the menu itself (no click to reach them).
 * Plain anchors: links cross into other `<html>` shells (/admin,
 * /api/docs) and route handlers, which client-side navigation can't do.
 * `autofocusFirst`: the first link takes focus when the panel opens.
 */
export const PanelLinks = ({
  links,
  autofocusFirst = false,
}: {
  links: readonly DevtoolsBarLink[];
  autofocusFirst?: boolean;
}) => (
  <ul aria-label='Links' className='dtb-menu'>
    {links.map((link, index) => (
      <li key={link.href}>
        <a
          href={link.href}
          data-autofocus={autofocusFirst && index === 0 ? '' : undefined}
          data-testid={DEVTOOLS_BAR_TEST_IDS.LINK(slugify(link.label))}
          className='dtb-menu__row'
          {...(link.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          <span>{link.label}</span>
          <span className='dtb-menu__detail'>
            {link.newTab ? <IconExternal size={10} /> : null}
            <span className='dtb-tone-faint'>{link.href}</span>
          </span>
        </a>
      </li>
    ))}
  </ul>
);
