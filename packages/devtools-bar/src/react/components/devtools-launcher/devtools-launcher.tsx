'use client';

import { type KeyboardEvent, type PointerEvent, useRef } from 'react';

import { cornerAfterArrow, nearestCorner } from '../../utils/launcher-corner';
import { IconWrench } from '../icons';
import {
  type DevtoolsLauncherProps,
  LAUNCHER_DRAG_THRESHOLD_PX,
} from './devtools-launcher.constants';

export const launcherLabel = (
  failed: number,
  autoplayCount: number | null
): string =>
  [
    'Developer tools',
    failed > 0
      ? `${failed} failed ${failed === 1 ? 'request' : 'requests'}`
      : null,
    autoplayCount !== null ? 'route autoplay running' : null,
  ]
    .filter(Boolean)
    .join(', ');

/**
 * The floating button that opens the panel, after Next's dev indicator.
 *
 * - Click toggles the panel. Dragging past 4px moves it instead, and on
 *   release it snaps to the nearest corner (the click that follows a drag is
 *   swallowed). Alt + an arrow key moves it a corner over, for the keyboard.
 * - The badge counts failed requests the developer hasn't looked at; it is
 *   `aria-hidden` because the button's name already says it.
 */
export const DevtoolsLauncher = ({
  buttonRef,
  panelId,
  open,
  onToggle,
  corner,
  onCornerChange,
  onDrag,
  failed,
  autoplayCount,
  testId,
}: DevtoolsLauncherProps) => {
  const press = useRef<{ x: number; y: number; dragging: boolean } | null>(
    null
  );
  const swallowClick = useRef(false);

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) {
      return;
    }
    press.current = { x: event.clientX, y: event.clientY, dragging: false };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const start = press.current;
    if (!start) {
      return;
    }
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.dragging && Math.hypot(dx, dy) < LAUNCHER_DRAG_THRESHOLD_PX) {
      return;
    }
    start.dragging = true;
    onDrag({ dx, dy });
  };

  const endPress = (
    event: PointerEvent<HTMLButtonElement>,
    cancelled: boolean
  ) => {
    const start = press.current;
    press.current = null;
    if (!start?.dragging) {
      return;
    }
    swallowClick.current = !cancelled;
    onDrag(null);
    if (!cancelled) {
      onCornerChange(
        nearestCorner(
          { x: event.clientX, y: event.clientY },
          { width: window.innerWidth, height: window.innerHeight }
        )
      );
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!event.altKey) {
      return;
    }
    const next = cornerAfterArrow(corner, event.key);
    if (next !== corner) {
      event.preventDefault();
      onCornerChange(next);
    }
  };

  return (
    <button
      ref={buttonRef}
      type='button'
      aria-label={launcherLabel(failed, autoplayCount)}
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      title='Developer tools (drag to move, Alt + arrows to change corner)'
      data-testid={testId}
      className='dtb-launcher'
      onClick={() => {
        if (swallowClick.current) {
          swallowClick.current = false;
          return;
        }
        onToggle();
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => endPress(event, false)}
      onPointerCancel={(event) => endPress(event, true)}
      onKeyDown={onKeyDown}
    >
      <IconWrench size={16} />
      {failed > 0 ? (
        <span aria-hidden className='dtb-launcher__badge'>
          {failed > 99 ? '99+' : failed}
        </span>
      ) : autoplayCount !== null ? (
        <span
          aria-hidden
          className='dtb-launcher__badge dtb-launcher__badge--ok'
        >
          ▶ {autoplayCount}
        </span>
      ) : null}
    </button>
  );
};
