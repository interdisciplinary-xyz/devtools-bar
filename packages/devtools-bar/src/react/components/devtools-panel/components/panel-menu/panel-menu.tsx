import { IconChevronRight } from '../../../icons';
import { PanelHeader } from '../panel-header';
import type { PanelMenuProps } from './panel-menu.constants';

/**
 * The panel's first page: who and where (readouts), the app's links, the
 * host's slots, and a row per drill-in page. On open the first link takes
 * focus (else the first row); coming back from a page, that page's row does.
 */
export const PanelMenu = ({
  title,
  readouts,
  links,
  slots,
  rows,
  returnedFrom,
  onOpen,
  onClose,
}: PanelMenuProps) => {
  // On open, the first link has `data-autofocus` itself when there are links.
  const focusRow = returnedFrom ?? (links ? null : rows[0]?.page);
  return (
    <>
      <PanelHeader title={title} onClose={onClose} />
      <div className='dtb-readouts'>{readouts}</div>
      {links}
      {/* The host's nodes: never reset or restyled by the package (styles.css). */}
      {slots ? <div className='dtb-slots'>{slots}</div> : null}
      {rows.length > 0 ? (
        <ul className='dtb-menu'>
          {rows.map((row) => (
            <li key={row.page}>
              <button
                type='button'
                onClick={() => onOpen(row.page)}
                data-autofocus={row.page === focusRow ? '' : undefined}
                className='dtb-menu__row'
              >
                <span>{row.label}</span>
                <span
                  className={`dtb-menu__detail${row.tone === 'error' ? ' dtb-tone-error' : ''}`}
                >
                  {row.detail}
                  <IconChevronRight size={12} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
};
