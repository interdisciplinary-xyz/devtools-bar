import type { RefObject } from 'react';

import type { LauncherCorner } from '../../utils/launcher-corner';

/** Pointer travel (px) before a press becomes a drag: a shaky click stays a click. */
export const LAUNCHER_DRAG_THRESHOLD_PX = 4;

export type LauncherDragOffset = { dx: number; dy: number };

export type DevtoolsLauncherProps = {
  buttonRef: RefObject<HTMLButtonElement | null>;
  panelId: string;
  open: boolean;
  onToggle: () => void;
  corner: LauncherCorner;
  onCornerChange: (corner: LauncherCorner) => void;
  /** Live offset while dragging, `null` when the drag ends. */
  onDrag: (offset: LauncherDragOffset | null) => void;
  /** Failed requests since the API page was last opened. */
  failed: number;
  /** Route-map autoplay: routes tried so far, while it runs. */
  autoplayCount: number | null;
  testId: string;
};
