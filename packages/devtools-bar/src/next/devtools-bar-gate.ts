import type { ReactNode } from 'react';

import type { DevtoolsBarGateOptions } from './gate';
import { shouldRenderDevtoolsBar } from './should-render-devtools-bar';

export type DevtoolsBarGateProps = DevtoolsBarGateOptions & {
  children: ReactNode;
};

/**
 * Server component: renders its children only when the gate says yes. Wrap
 * the bar in it in a layout, so a page whose gate says no never even loads
 * the bar's chunk:
 *
 *   <DevtoolsBarGate mode='dev-only'>
 *     <DevtoolsBarLazy appId='myapp' links={[{ label: 'Admin', href: '/admin' }]} />
 *   </DevtoolsBarGate>
 */
export async function DevtoolsBarGate({
  children,
  ...options
}: DevtoolsBarGateProps): Promise<ReactNode> {
  return (await shouldRenderDevtoolsBar(options)) ? children : null;
}
