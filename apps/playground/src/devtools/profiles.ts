import type { DevtoolsBarGateOptions } from '@interdisciplinary/devtools-bar/next';
import type {
  DevtoolsBarFeatures,
  DevtoolsBarLegacyFoldKey,
  DevtoolsBarLink,
} from '@interdisciplinary/devtools-bar/react';

/**
 * How each consumer app will configure the shared bar, written down once so
 * the playground can show each one. Switching profile is the playground's
 * own "Profile" switch. These are the adapters' future props, verbatim.
 */
export type ProfileId = 'unified' | 'youdesc' | 'respect.click' | 'empatalk';

export type Profile = {
  id: ProfileId;
  description: string;
  links: DevtoolsBarLink[];
  storagePrefix: string;
  legacyFoldKeys: DevtoolsBarLegacyFoldKey[];
  gate: DevtoolsBarGateOptions;
  features: DevtoolsBarFeatures;
  /**
   * Which host-provided extras the adapter passes. `locale: 'drop-up'` is
   * empatalk's `<LanguageSwitcher dropUp>` (a menu that opens above the bar);
   * `status: 'wide'` is youdesc's real readout (locale + quota + model id).
   */
  slots: { locale: false | 'inline' | 'drop-up'; status: false | 'short' | 'wide' };
  switches: { releaseStage: boolean; user: boolean };
  /** Shown beside the app id (empatalk's brand). */
  brandLabel?: string;
};

export const PROFILES: Record<ProfileId, Profile> = {
  unified: {
    id: 'unified',
    description: 'Every feature from all three bars at once.',
    links: [
      { href: '/admin', label: 'Admin' },
      { href: '/brand-voice', label: 'Brand voice' },
      { href: '/design-system', label: 'Design system' },
      { href: '/test-check', label: 'Test check' },
      { href: '/api/docs', label: 'API docs', devOnly: true },
      { href: '/api/dev/email-preview', label: 'Emails', devOnly: true },
      { href: '/api/health', label: 'Health', newTab: true },
    ],
    storagePrefix: 'playground_',
    legacyFoldKeys: [],
    gate: {
      mode: 'dev-or-local-host',
      localClient: 'header',
      legacyOptOutCookies: ['dev-bar'],
    },
    features: {},
    slots: { locale: 'drop-up', status: 'wide' },
    switches: { releaseStage: true, user: true },
    brandLabel: 'all-in-one',
  },
  youdesc: {
    id: 'youdesc',
    description:
      'Same-tab links, status + locale slots, shows on a local prod build (Host check incl. youdesc.local).',
    links: [
      { href: '/admin', label: 'Admin' },
      { href: '/brand-voice', label: 'Brand voice' },
      { href: '/design-system', label: 'Design system' },
      { href: '/test-check', label: 'Test check' },
    ],
    storagePrefix: 'youdesc_',
    legacyFoldKeys: [{ key: 'yt-manager:dev-bar-folded', foldedValue: 'folded' }],
    gate: {
      mode: 'dev-or-local-host',
      localClient: 'host',
      extraLocalHostnames: ['youdesc.local'],
    },
    features: {},
    slots: { locale: 'inline', status: 'wide' },
    switches: { releaseStage: false, user: true },
  },
  'respect.click': {
    id: 'respect.click',
    description:
      'devOnly links (API docs, Emails), dev-bar=off opt-out cookie, hidden under tests, lazy chunk.',
    links: [
      { href: '/admin', label: 'Admin' },
      { href: '/design-system', label: 'Design system' },
      { href: '/test-check', label: 'Test check' },
      { href: '/api/docs', label: 'API docs', devOnly: true },
      { href: '/api/dev/email-preview', label: 'Emails', devOnly: true },
    ],
    storagePrefix: 'respect_',
    legacyFoldKeys: [{ key: 'dev-bar', foldedValue: 'folded' }],
    gate: {
      mode: 'dev-or-local-host',
      localClient: 'host',
      legacyOptOutCookies: ['dev-bar'],
    },
    features: {},
    slots: { locale: false, status: false },
    switches: { releaseStage: false, user: true },
  },
  empatalk: {
    id: 'empatalk',
    description:
      'Dev-only (stripped from prod), node-half local-client header, new-tab links, release-stage switch.',
    links: [
      { href: '/admin', label: 'CMS', newTab: true },
      { href: '/design-system', label: 'Design system', newTab: true },
      { href: '/test-check', label: 'Test check', newTab: true },
      { href: '/api/docs', label: 'API docs', newTab: true },
      { href: '/api/health', label: 'Health', newTab: true },
    ],
    // Keeps the pre-package keys (`empatalk_dev_toolbar_collapsed`, …).
    storagePrefix: 'empatalk_',
    legacyFoldKeys: [],
    gate: { mode: 'dev-only', localClient: 'header' },
    features: {},
    slots: { locale: 'drop-up', status: false },
    switches: { releaseStage: true, user: true },
    brandLabel: 'empatalk',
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

export const toProfileId = (v: string | undefined): ProfileId =>
  v && v in PROFILES ? (v as ProfileId) : 'unified';
export const toUserId = (v: string | undefined): FakeUserId =>
  v && v in FAKE_USERS ? (v as FakeUserId) : 'anon';
