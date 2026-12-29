import type { ReactNode } from 'react';

import { IconChevronLeft, IconClose } from '../../../icons';

/**
 * A page's header: on a drill-in page a back button named after the menu
 * (it takes focus on arrival), always a close button at the end.
 */
export const PanelHeader = ({
  title,
  onBack,
  onClose,
}: {
  title: ReactNode;
  onBack?: () => void;
  onClose: () => void;
}) => (
  <div className='dtb-panel__header'>
    {onBack ? (
      <button
        type='button'
        onClick={onBack}
        aria-label='Back to menu'
        data-autofocus=''
        className='dtb-icon-button'
      >
        <IconChevronLeft size={14} />
      </button>
    ) : null}
    <span className='dtb-panel__title'>{title}</span>
    <button
      type='button'
      onClick={onClose}
      aria-label='Close developer tools'
      className='dtb-icon-button'
    >
      <IconClose size={14} />
    </button>
  </div>
);
