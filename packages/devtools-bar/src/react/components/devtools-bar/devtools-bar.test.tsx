// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { installRequestLog } from '../../utils/request-log';
import { DevtoolsBar } from './devtools-bar';
import { DEVTOOLS_BAR_TEST_IDS } from './devtools-bar.constants';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const render = async (ui: React.ReactNode) => {
  await act(async () => {
    root.render(ui);
  });
};

const q = <T extends Element>(selector: string) =>
  container.querySelector<T>(selector);
const byTestId = <T extends Element>(id: string) =>
  q<T>(`[data-testid='${id}']`);
const launcher = () =>
  byTestId<HTMLButtonElement>(DEVTOOLS_BAR_TEST_IDS.TOGGLE)!;
const panel = () => byTestId<HTMLElement>(DEVTOOLS_BAR_TEST_IDS.PANEL);
const press = (key: string, init: KeyboardEventInit = {}) =>
  act(async () => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, ...init })
    );
  });

const LINKS = [{ href: '/a', label: 'A' }];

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

  it('asks the dev server for nothing while the logger is off', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await render(<DevtoolsBar appId='app' links={[]} />);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('never polls the server log with serverRequestLog off', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await render(
      <DevtoolsBar
        appId='app'
        links={[]}
        features={{
          requestLogger: true,
          routeMap: false,
          serverRequestLog: false,
        }}
      />
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('renders on a local hostname', async () => {
    expect(window.location.hostname).toBe('localhost');
    await render(<DevtoolsBar appId='app' links={LINKS} />);
    expect(byTestId(DEVTOOLS_BAR_TEST_IDS.ROOT)).not.toBeNull();
  });

  it('renders on a host the app trusts through extraLocalHostnames only', async () => {
    const happyDOM = (
      window as unknown as { happyDOM: { setURL(url: string): void } }
    ).happyDOM;
    happyDOM.setURL('http://myapp.test/');
    try {
      await render(<DevtoolsBar appId='app' links={[]} />);
      expect(byTestId(DEVTOOLS_BAR_TEST_IDS.ROOT)).toBeNull();
      await act(async () => root.unmount());
      root = createRoot(container);
      await render(
        <DevtoolsBar
          appId='app'
          links={[]}
          extraLocalHostnames={['myapp.test']}
        />
      );
      expect(byTestId(DEVTOOLS_BAR_TEST_IDS.ROOT)).not.toBeNull();
    } finally {
      happyDOM.setURL('http://localhost/');
    }
  });

  it('starts closed in the default corner, and opens the menu on click', async () => {
    await render(<DevtoolsBar appId='app' locale='pl' links={LINKS} />);
    expect(
      byTestId(DEVTOOLS_BAR_TEST_IDS.ROOT)?.getAttribute('data-corner')
    ).toBe('bottom-right');
    expect(launcher().getAttribute('aria-expanded')).toBe('false');
    expect(panel()).toBeNull();

    await act(async () => launcher().click());
    expect(launcher().getAttribute('aria-expanded')).toBe('true');
    expect(launcher().getAttribute('aria-controls')).toBe(panel()?.id);
    expect(panel()?.getAttribute('role')).toBe('dialog');
    expect(panel()?.textContent).toContain('app · pl');
    // The links are in the menu itself, and the first one takes focus.
    expect(byTestId(DEVTOOLS_BAR_TEST_IDS.LINK('a'))).not.toBeNull();
    expect(document.activeElement).toBe(
      byTestId(DEVTOOLS_BAR_TEST_IDS.LINK('a'))
    );
  });

  it('drills into a page and back with Esc, then closes with Esc onto the launcher', async () => {
    const SWITCH = {
      id: 'stage',
      label: 'Stage',
      value: 'a',
      options: [{ value: 'a', label: 'A' }],
      onChange: () => {},
    };
    await render(<DevtoolsBar appId='app' links={LINKS} switches={[SWITCH]} />);
    await act(async () => launcher().click());
    const row = [...panel()!.querySelectorAll('button')].find((b) =>
      b.textContent?.startsWith('Switches')
    )!;
    await act(async () => row.click());
    expect(panel()?.dataset.page).toBe('switches');
    expect(byTestId(DEVTOOLS_BAR_TEST_IDS.SWITCH('stage'))).not.toBeNull();
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Back to menu'
    );

    await press('Escape');
    expect(panel()?.dataset.page).toBe('menu');
    expect(document.activeElement?.textContent).toContain('Switches');

    await press('Escape');
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(launcher());
  });

  it('closes on a press outside, without taking focus', async () => {
    await render(<DevtoolsBar appId='app' links={LINKS} />);
    await act(async () => launcher().click());
    await act(async () => {
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    });
    expect(panel()).toBeNull();
  });

  it("shows the host's slots in the menu", async () => {
    await render(
      <DevtoolsBar
        appId='app'
        links={[]}
        slots={{ locale: <button type='button'>EN</button> }}
      />
    );
    await act(async () => launcher().click());
    expect(q('.dtb-slots button')?.textContent).toBe('EN');
  });

  it('moves a corner over with Alt + arrow and remembers it', async () => {
    await render(<DevtoolsBar appId='app' links={[]} storagePrefix='t_' />);
    launcher().focus();
    await press('ArrowLeft', { altKey: true });
    expect(
      byTestId(DEVTOOLS_BAR_TEST_IDS.ROOT)?.getAttribute('data-corner')
    ).toBe('bottom-left');
    expect(localStorage.getItem('t_dev_toolbar_corner')).toBe('bottom-left');

    await act(async () => root.unmount());
    root = createRoot(container);
    await render(<DevtoolsBar appId='app' links={[]} storagePrefix='t_' />);
    expect(
      byTestId(DEVTOOLS_BAR_TEST_IDS.ROOT)?.getAttribute('data-corner')
    ).toBe('bottom-left');
  });

  it('counts failed requests on the launcher until the API page is opened', async () => {
    // A plain assignment, not vi.spyOn: the log must be able to wrap it.
    const realFetch = window.fetch;
    window.fetch = vi
      .fn()
      .mockResolvedValue(new Response('nope', { status: 500 }));
    // The log patches fetch only under `next dev`; install it over the mock.
    vi.stubEnv('NODE_ENV', 'development');
    installRequestLog();
    try {
      await render(
        <DevtoolsBar
          appId='app'
          links={[]}
          features={{
            requestLogger: true,
            routeMap: false,
            serverRequestLog: false,
          }}
        />
      );
      await act(async () => {
        await window.fetch('/api/broken');
      });
      expect(launcher().getAttribute('aria-label')).toBe(
        'Developer tools, 1 failed request'
      );
      expect(q('.dtb-launcher__badge')?.textContent).toBe('1');

      await act(async () => launcher().click());
      // No links: the first row (API requests) has focus.
      await act(async () =>
        (document.activeElement as HTMLButtonElement).click()
      );
      expect(panel()?.dataset.page).toBe('api');
      await press('Escape');
      await press('Escape');
      expect(q('.dtb-launcher__badge')).toBeNull();
    } finally {
      vi.unstubAllEnvs();
      window.fetch = realFetch;
    }
  });
});
