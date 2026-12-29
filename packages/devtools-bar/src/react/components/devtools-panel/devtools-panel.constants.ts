import type { ReactNode, RefObject } from 'react';

/** The panel's pages: the menu, and the three it drills into. */
export type PanelPage = 'menu' | 'links' | 'switches' | 'api';

export type DevtoolsPanelProps = {
  id: string;
  /** The launcher and panel together: a press outside it closes the panel. */
  rootRef: RefObject<HTMLElement | null>;
  page: PanelPage;
  onPageChange: (page: PanelPage) => void;
  /** `focusLauncher`: Esc or the close button (true) vs. a press elsewhere (false). */
  onClose: (focusLauncher: boolean) => void;
  testId: string;
  children: ReactNode;
};
