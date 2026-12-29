import type { ReactNode } from 'react';

import type { PanelPage } from '../../devtools-panel.constants';

export type PanelMenuRow = {
  page: Exclude<PanelPage, 'menu'>;
  label: string;
  /** Shown at the row's end, e.g. a count. */
  detail?: ReactNode;
  tone?: 'error';
};

export type PanelMenuProps = {
  title: string;
  readouts: ReactNode;
  /** The app's links, right under the readouts. */
  links: ReactNode;
  slots: ReactNode;
  rows: readonly PanelMenuRow[];
  /** The page the developer just came back from: its row takes focus. */
  returnedFrom: PanelPage | null;
  onOpen: (page: PanelMenuRow['page']) => void;
  onClose: () => void;
};
