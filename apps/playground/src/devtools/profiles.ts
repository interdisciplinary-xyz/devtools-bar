import type { DevtoolsBarGateOptions } from '@interdisciplinary/devtools-bar/next';
import { payloadDevtoolsLinks } from '@interdisciplinary/devtools-bar/payload';
import type {
  DevtoolsBarFeatures,
  DevtoolsBarLink,
} from '@interdisciplinary/devtools-bar/react';

/**
 * Stack presets: each one wires the package a different way a Next.js +
 * Payload app might, so the playground can show each. Switching preset is
 * the playground's own "Preset" switch. These are an adapter's props, verbatim.
 */
export type ProfileId = 'everything' | 'next-dev' | 'payload' | 'node-half';

export const DEFAULT_PROFILE_ID: ProfileId = 'everything';

/** The fake Payload config the `payload` preset and `/admin` read. */
export const PAYLOAD_CONFIG = { routes: {}, graphQL: {} };

export type Profile = {
  id: ProfileId;
  /** Shown in the bar's "Preset" switch. */
  label: string;
  description: string;
  links: DevtoolsBarLink[];
  storagePrefix: string;
  gate: DevtoolsBarGateOptions;
  features: DevtoolsBarFeatures;
  /**
   * Which host-provided extras the adapter passes. `locale: 'drop-up'` is a
   * language switcher whose menu opens above the bar; `status: 'wide'` is an
   * app's assistant status readout (locale + quota + model id).
   */
  slots: {
    locale: false | 'inline' | 'drop-up';
    status: false | 'short' | 'wide';
  };
  switches: { releaseStage: boolean; user: boolean };
  /** Shown beside the app id. */
  brandLabel?: string;
};

export const PROFILES: Record<ProfileId, Profile> = {
  everything: {
    id: 'everything',
    label: 'everything',
    description:
      'Every feature at once: Payload links, devOnly and new-tab links, node half, both slots, every switch.',
    links: [
      ...payloadDevtoolsLinks(PAYLOAD_CONFIG),
      { href: '/brand-voice', label: 'Brand voice' },
      { href: '/design-system', label: 'Design system' },
      { href: '/test-check', label: 'Test check' },
      { href: '/api/docs', label: 'API docs', devOnly: true },
      { href: '/api/dev/email-preview', label: 'Emails', devOnly: true },
      { href: '/api/health', label: 'Health', newTab: true },
    ],
    storagePrefix: 'playground_',
    gate: {
      mode: 'dev-or-local-host',
      localClient: 'header',
      optOutCookies: ['dev-bar'],
    },
    features: {},
    slots: { locale: 'drop-up', status: 'wide' },
    switches: { releaseStage: true, user: true },
    brandLabel: 'all-in-one',
  },
  'next-dev': {
    id: 'next-dev',
    label: 'next dev',
    description:
      'Plain `next dev`, no node half: Host check (incl. myapp.local) also on a local prod build, route map from /sitemap.xml, same-tab links, inline locale + wide status slots.',
    links: [
      { href: '/admin', label: 'Admin' },
      { href: '/brand-voice', label: 'Brand voice' },
      { href: '/design-system', label: 'Design system' },
      { href: '/test-check', label: 'Test check' },
    ],
    storagePrefix: 'next_dev_',
    gate: {
      mode: 'dev-or-local-host',
      localClient: 'host',
      extraLocalHostnames: ['myapp.local'],
    },
    // No custom server.js: no server log; the route map reads /sitemap.xml.
    features: { serverRequestLog: false },
    slots: { locale: 'inline', status: 'wide' },
    switches: { releaseStage: false, user: true },
  },
  payload: {
    id: 'payload',
    label: 'payload',
    description:
      'Links from payloadDevtoolsLinks (Admin, GraphQL) + devOnly API docs and Emails, dev-bar=off opt-out cookie, hidden under tests, no slots.',
    links: [
      ...payloadDevtoolsLinks(PAYLOAD_CONFIG),
      { href: '/design-system', label: 'Design system' },
      { href: '/test-check', label: 'Test check' },
      { href: '/api/docs', label: 'API docs', devOnly: true },
      { href: '/api/dev/email-preview', label: 'Emails', devOnly: true },
    ],
    storagePrefix: 'payload_',
    gate: {
      mode: 'dev-or-local-host',
      localClient: 'host',
      optOutCookies: ['dev-bar'],
    },
    features: { serverRequestLog: false },
    slots: { locale: false, status: false },
    switches: { releaseStage: false, user: true },
  },
  'node-half': {
    id: 'node-half',
    label: 'node half',
    description:
      'Dev-only (absent from a prod build), local-client header from the custom server, new-tab links, release-stage switch, drop-up locale, brand label.',
    links: [
      { href: '/admin', label: 'CMS', newTab: true },
      { href: '/design-system', label: 'Design system', newTab: true },
      { href: '/test-check', label: 'Test check', newTab: true },
      { href: '/api/docs', label: 'API docs', newTab: true },
      { href: '/api/health', label: 'Health', newTab: true },
    ],
    storagePrefix: 'node_half_',
    gate: { mode: 'dev-only', localClient: 'header' },
    features: {},
    slots: { locale: 'drop-up', status: false },
    switches: { releaseStage: true, user: true },
    brandLabel: 'my brand',
  },
};

export const PROFILE_IDS = Object.keys(PROFILES) as ProfileId[];

export const COOKIES = {
  PROFILE: 'pg_profile',
  USER: 'pg_user',
  STAGE: 'pg_stage',
  LOCALE: 'pg_locale',
} as const;

export const LOCALES = ['en', 'pl'] as const;
export const DEFAULT_LOCALE = 'en';

export const RELEASE_STAGES = ['alpha', 'beta', 'ga'] as const;

export const FAKE_USERS = {
  anon: null,
  creator: { email: 'creator@example.test', plan: 'pro', role: 'creator' },
  admin: { email: 'admin@example.test', plan: 'team', role: 'admin' },
} as const;
export type FakeUserId = keyof typeof FAKE_USERS;

/** Unknown values, including pre-preset cookie values, fall back to the default. */
export const toProfileId = (v: string | undefined): ProfileId =>
  v && Object.hasOwn(PROFILES, v) ? (v as ProfileId) : DEFAULT_PROFILE_ID;
export const toUserId = (v: string | undefined): FakeUserId =>
  v && v in FAKE_USERS ? (v as FakeUserId) : 'anon';
