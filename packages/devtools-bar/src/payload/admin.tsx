import { DevtoolsBarGate } from '../next/devtools-bar-gate';
import { DevtoolsBarLazy } from '../react/lazy';
import {
  type DevtoolsBarAdminOptions,
  type PayloadConfigLike,
  payloadDevtoolsGraphql,
  payloadDevtoolsLinks,
} from './index.js';

export type DevtoolsBarAdminProps = {
  /** Payload passes its instance to every admin server component. */
  payload?: { config?: PayloadConfigLike };
  /** Set by `devtoolsBarPlugin`. */
  devtools?: DevtoolsBarAdminOptions;
};

/**
 * `@interdisciplinary/devtools-bar/payload/admin`: the bar in Payload's
 * `/admin`, which renders its own `<html>` so no app layout reaches it.
 * `devtoolsBarPlugin` mounts it; it is a server component, so the gate runs
 * on the server and the bar's chunk loads only when the gate says yes.
 */
export async function DevtoolsBarAdmin({
  payload,
  devtools = {},
}: DevtoolsBarAdminProps) {
  const {
    appId = 'payload',
    links = [],
    replaceLinks = false,
    gate,
    ...bar
  } = devtools;
  const config = payload?.config ?? {};
  return (
    <DevtoolsBarGate {...gate}>
      <DevtoolsBarLazy
        {...bar}
        appId={appId}
        shell='admin'
        links={
          replaceLinks ? links : [...payloadDevtoolsLinks(config), ...links]
        }
        extraLocalHostnames={gate?.extraLocalHostnames}
        graphql={payloadDevtoolsGraphql(config)}
      />
    </DevtoolsBarGate>
  );
}
