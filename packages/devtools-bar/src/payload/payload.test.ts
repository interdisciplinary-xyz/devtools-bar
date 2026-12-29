import { describe, expect, it } from 'vitest';

import {
  DEVTOOLS_BAR_ADMIN_COMPONENT,
  devtoolsBarPlugin,
  payloadDevtoolsGraphql,
  payloadDevtoolsLinks,
} from './index.js';

describe('payloadDevtoolsLinks', () => {
  it('links the admin and the GraphQL playground by default', () => {
    expect(payloadDevtoolsLinks({})).toEqual([
      { label: 'Admin', href: '/admin' },
      { label: 'GraphQL', href: '/api/graphql-playground', devOnly: true },
    ]);
  });

  it('follows custom routes and drops GraphQL when it is off', () => {
    expect(
      payloadDevtoolsLinks({
        routes: { admin: '/cms' },
        graphQL: { disable: true },
      })
    ).toEqual([{ label: 'Admin', href: '/cms' }]);
  });

  it('keeps the playground link in production builds when Payload does', () => {
    const [, graphql] = payloadDevtoolsLinks({
      graphQL: { disablePlaygroundInProduction: false },
    });
    expect(graphql?.devOnly).toBe(false);
  });
});

describe('payloadDevtoolsGraphql', () => {
  it('names the GraphQL endpoint, or none when GraphQL is off', () => {
    expect(payloadDevtoolsGraphql({ routes: { api: '/v1' } })).toEqual({
      endpoints: ['/v1/graphql'],
    });
    expect(
      payloadDevtoolsGraphql({ graphQL: { disable: true } })
    ).toBeUndefined();
  });
});

describe('devtoolsBarPlugin', () => {
  it('appends the admin component to admin.components.header', () => {
    const config = devtoolsBarPlugin({ appId: 'myapp' })({
      admin: { user: 'users', components: { header: ['/src/header#Header'] } },
    });
    expect(config.admin?.user).toBe('users');
    expect(config.admin?.components?.header).toEqual([
      '/src/header#Header',
      {
        path: DEVTOOLS_BAR_ADMIN_COMPONENT,
        serverProps: { devtools: { appId: 'myapp' } },
      },
    ]);
  });

  it('mounts the app’s own component when given one', () => {
    const config = devtoolsBarPlugin({
      component: '/src/devtools/admin#AdminBar',
    })({});
    expect(config.admin?.components?.header).toEqual([
      '/src/devtools/admin#AdminBar',
    ]);
  });

  it('adds nothing when disabled', () => {
    const input = { admin: {} };
    expect(devtoolsBarPlugin({ enabled: false })(input)).toBe(input);
  });
});
