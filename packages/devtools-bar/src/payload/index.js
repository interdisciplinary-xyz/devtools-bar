/**
 * `@interdisciplinary/devtools-bar/payload`: Payload CMS integration. Plain
 * JavaScript with declarations beside it, so `payload.config.ts` can import
 * it under Payload's own CLI too. It never imports `payload`: the config is
 * typed by shape, and an app without Payload never installs it.
 */

/** The admin component the plugin mounts, as Payload's import map resolves it. */
export const DEVTOOLS_BAR_ADMIN_COMPONENT =
  '@interdisciplinary/devtools-bar/payload/admin#DevtoolsBarAdmin';

const routesOf = (config) => ({
  admin: config?.routes?.admin ?? '/admin',
  api: config?.routes?.api ?? '/api',
  graphQL: config?.routes?.graphQL ?? '/graphql',
  graphQLPlayground: config?.routes?.graphQLPlayground ?? '/graphql-playground',
});

/**
 * The links a Payload app's bar starts from: the admin panel and, when
 * GraphQL is on, its playground (which Payload serves only in development by
 * default, hence `devOnly`).
 *
 * @param {import('./index').PayloadConfigLike} config
 * @returns {import('../react/components/devtools-bar/devtools-bar.constants').DevtoolsBarLink[]}
 */
export function payloadDevtoolsLinks(config) {
  const routes = routesOf(config);
  const links = [{ label: 'Admin', href: routes.admin }];
  if (!config?.graphQL?.disable) {
    links.push({
      label: 'GraphQL',
      href: `${routes.api}${routes.graphQLPlayground}`,
      devOnly: config?.graphQL?.disablePlaygroundInProduction !== false,
    });
  }
  return links;
}

/**
 * The GraphQL endpoint of a Payload config, for `DevtoolsBar`'s `graphql`
 * prop, or none when GraphQL is off.
 *
 * @param {import('./index').PayloadConfigLike} config
 * @returns {{ endpoints: string[] } | undefined}
 */
export function payloadDevtoolsGraphql(config) {
  if (config?.graphQL?.disable) {
    return undefined;
  }
  const routes = routesOf(config);
  return { endpoints: [`${routes.api}${routes.graphQL}`] };
}

/**
 * A Payload plugin that mounts the bar in `/admin`, through
 * `admin.components.header`, behind the same server gate as the app.
 *
 *   plugins: [devtoolsBarPlugin({ appId: 'myapp', storagePrefix: 'myapp_' })]
 *
 * By default it renders the package's own `DevtoolsBarAdmin` with the links
 * of `payloadDevtoolsLinks`, plus any `links` given. Pass `component` to
 * mount the app's own adapter instead.
 *
 * @template {import('./index').PayloadConfigLike} T
 * @param {import('./index').DevtoolsBarPluginOptions} [options]
 * @returns {(config: T) => T}
 */
export function devtoolsBarPlugin(options = {}) {
  return (config) => {
    if (options.enabled === false) {
      return config;
    }
    const { component, enabled: _enabled, ...bar } = options;
    const mount = component ?? {
      path: DEVTOOLS_BAR_ADMIN_COMPONENT,
      serverProps: { devtools: bar },
    };
    const components = config.admin?.components ?? {};
    return {
      ...config,
      admin: {
        ...config.admin,
        components: {
          ...components,
          header: [...(components.header ?? []), mount],
        },
      },
    };
  };
}
