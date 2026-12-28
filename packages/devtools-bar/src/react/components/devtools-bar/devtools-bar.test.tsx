// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DevtoolsBar } from './devtools-bar';
import { DEVTOOLS_BAR_TEST_IDS } from './devtools-bar.constants';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const render = async (ui: React.ReactNode) => {
  await act(async () => {
    root.render(ui);
  });
};

const q = <T extends Element>(selector: string) =>
  container.querySelector<T>(selector);

describe('<DevtoolsBar> (DOM)', () => {
  beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  it('asks the dev server for nothing while the route map is off', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await render(<DevtoolsBar appId='app' links={[]} />);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('renders on a local hostname', async () => {
    expect(window.location.hostname).toBe('localhost');
    await render(<DevtoolsBar appId='app' links={[{ href: '/a', label: 'A' }]} />);
    expect(q(`[data-testid='${DEVTOOLS_BAR_TEST_IDS.ROOT}']`)).not.toBeNull();
  });

  it('renders on a host the app trusts through extraLocalHostnames only', async () => {
    const happyDOM = (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM;
    happyDOM.setURL('http://myapp.test/');
    try {
      await render(<DevtoolsBar appId='app' links={[]} />);
      expect(q(`[data-testid='${DEVTOOLS_BAR_TEST_IDS.ROOT}']`)).toBeNull();
      await act(async () => root.unmount());
      root = createRoot(container);
      await render(<DevtoolsBar appId='app' links={[]} extraLocalHostnames={['myapp.test']} />);
      expect(q(`[data-testid='${DEVTOOLS_BAR_TEST_IDS.ROOT}']`)).not.toBeNull();
    } finally {
      happyDOM.setURL('http://localhost/');
    }
  });

  it('folding with the end "Fold developer tools" button moves focus to the toggle', async () => {
    await render(<DevtoolsBar appId='app' links={[{ href: '/a', label: 'A' }]} />);
    const fold = q<HTMLButtonElement>("[aria-label='Fold developer tools']");
    expect(fold).not.toBeNull();
    fold!.focus();
    await act(async () => fold!.click());

    const toggle = q<HTMLButtonElement>(`[data-testid='${DEVTOOLS_BAR_TEST_IDS.TOGGLE}']`);
    expect(q("[aria-label='Fold developer tools']")).toBeNull();
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });

  it('keeps the slots in the end group, outside any scroller, without a layout engine', async () => {
    await render(
      <DevtoolsBar
        appId='app'
        links={[]}
        slots={{ locale: <button type='button'>EN</button> }}
      />
    );
    const end = q('.dtb-end');
    expect(end?.getAttribute('data-slots')).toBe('inline');
    expect(end?.querySelector('.dtb-slots button')?.textContent).toBe('EN');
    expect(q("[aria-label='More developer tools']")).toBeNull();
  });

  it('moves slots that would leave the links no room into a tray, which opens and closes', async () => {
    const real = HTMLElement.prototype.getBoundingClientRect;
    // happy-dom has no layout: give the slots youdesc's width on a 0px row.
    const spy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        return this.classList.contains('dtb-slots')
          ? ({ width: 444, height: 44 } as DOMRect)
          : real.call(this);
      });
    try {
      await render(
        <DevtoolsBar
          appId='app'
          links={[{ href: '/a', label: 'A' }]}
          slots={{ status: <span>quota · model</span> }}
        />
      );
      const end = q('.dtb-end');
      expect(end?.getAttribute('data-slots')).toBe('tray');
      const more = q<HTMLButtonElement>("[aria-label='More developer tools'][aria-expanded]");
      const tray = q<HTMLElement>('.dtb-slots');
      expect(more?.getAttribute('aria-expanded')).toBe('false');
      expect(more?.getAttribute('aria-controls')).toBe(tray?.id);
      expect(tray?.dataset.open).toBe('false');

      await act(async () => more!.click());
      expect(more?.getAttribute('aria-expanded')).toBe('true');
      expect(tray?.dataset.open).toBe('true');

      await act(async () => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      });
      expect(tray?.dataset.open).toBe('false');
      expect(document.activeElement).toBe(more);
    } finally {
      spy.mockRestore();
    }
  });

  it("sets the logger's aria-controls only while its list is mounted", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ entries: [], lastId: 0 })));
    try {
      await render(
        <DevtoolsBar appId='app' links={[]} features={{ requestLogger: true, routeMap: false }} />
      );
      const listToggle = [...container.querySelectorAll<HTMLButtonElement>('.dtb-button')].find(
        (b) => b.hasAttribute('aria-expanded') && /list/.test(b.textContent ?? '')
      );
      expect(listToggle).toBeDefined();
      if (listToggle!.getAttribute('aria-expanded') === 'true') {
        await act(async () => listToggle!.click());
      }
      expect(listToggle!.getAttribute('aria-expanded')).toBe('false');
      expect(listToggle!.hasAttribute('aria-controls')).toBe(false);

      await act(async () => listToggle!.click());
      const id = listToggle!.getAttribute('aria-controls');
      expect(id).toBeTruthy();
      expect(document.getElementById(id!)).not.toBeNull();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
