'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';

import type { DevtoolsPanelProps } from './devtools-panel.constants';

const useBrowserLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

const FOCUSABLE =
  'button:not(:disabled), a[href], input, select, textarea, [tabindex]';

/**
 * The card the launcher opens: a non-modal dialog (the page behind stays
 * usable). It owns closing and focus:
 *
 * - Esc on a drill-in page goes back to the menu; on the menu it closes the
 *   panel and returns focus to the launcher. An Esc a host slot already
 *   handled (its own menu, `defaultPrevented`) is left alone.
 * - A press outside the launcher and panel closes it, focus untouched.
 * - On open and on every page change, focus goes to the page's
 *   `[data-autofocus]` element, else its first focusable one.
 */
export const DevtoolsPanel = ({
  id,
  rootRef,
  page,
  onPageChange,
  onClose,
  testId,
  children,
}: DevtoolsPanelProps) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useBrowserLayoutEffect(() => {
    const panel = panelRef.current;
    const target =
      panel?.querySelector<HTMLElement>('[data-autofocus]') ??
      panel?.querySelector<HTMLElement>(FOCUSABLE);
    target?.focus();
  }, [page]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) {
        return;
      }
      if (page === 'menu') {
        onClose(true);
      } else {
        onPageChange('menu');
      }
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && !rootRef.current?.contains(target)) {
        onClose(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [page, onClose, onPageChange, rootRef]);

  return (
    <div
      ref={panelRef}
      id={id}
      role='dialog'
      aria-label='Developer tools'
      data-page={page}
      data-testid={testId}
      className='dtb-panel'
    >
      {children}
    </div>
  );
};
