import { IconChevronRight } from '../../../icons';
import { PanelHeader } from '../panel-header';
import type { PanelMenuProps } from './panel-menu.constants';

/**
 * The panel's first page: who and where (readouts), the host's slots, and a
 * row per drill-in page. The first row takes focus on open; coming back
 * from a page, that page's row does.
 */
export const PanelMenu = ({
  title,
  readouts,
  slots,
  rows,
  returnedFrom,
  onOpen,
  onClose,
}: PanelMenuProps) => {
  const focusRow = returnedFrom ?? rows[0]?.page;
  return (
    <>
      <PanelHeader title={title} onClose={onClose} />
      <div className='dtb-readouts'>{readouts}</div>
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
