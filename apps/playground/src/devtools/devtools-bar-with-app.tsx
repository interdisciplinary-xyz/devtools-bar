'use client';

// In the lazy adapter, as in the apps: the stylesheet ships with the bar's
// on-demand chunk, never with the pages (tools/check-not-shipped.mjs).
import '@interdisciplinary/devtools-bar/styles.css';

import {
  DevtoolsBar,
  type DevtoolsBarShell,
  type DevtoolsBarSwitch,
} from '@interdisciplinary/devtools-bar/react';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

import {
  COOKIES,
  DEFAULT_LOCALE,
  FAKE_USERS,
  type FakeUserId,
  LOCALES,
  PROFILE_IDS,
  PROFILES,
  type ProfileId,
  RELEASE_STAGES,
} from './profiles';

export type DevtoolsBarWithAppProps = {
  profileId: ProfileId;
  userId: FakeUserId;
  stage: string;
  locale: string;
  shell: DevtoolsBarShell;
  insetStart?: string;
  localeSlot: ReactNode;
  statusSlot: ReactNode;
};

const setCookie = (name: string, value: string) => {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
};

/**
 * The playground's adapter, shaped like empatalk's `dev-toolbar-with-app`:
 * read the host's state (here: cookies standing in for auth, brand, release
 * stage) and hand it to the package as props.
 */
export const DevtoolsBarWithApp = ({
  profileId,
  userId,
  stage,
  locale,
  shell,
  insetStart,
  localeSlot,
  statusSlot,
}: DevtoolsBarWithAppProps) => {
  const router = useRouter();
  const profile = PROFILES[profileId];

  const set = (name: string) => (value: string) => {
    setCookie(name, value);
    router.refresh();
  };

  const switches: DevtoolsBarSwitch[] = [
    {
      id: 'profile',
      label: 'Profile',
      value: profileId,
      options: PROFILE_IDS.map((id) => ({
        value: id,
        label: id === 'respect.click' ? 'respect' : id,
        title: PROFILES[id].description,
      })),
      // A full reload: the gate mode and storage prefix change with it.
      onChange: (v) => {
        setCookie(COOKIES.PROFILE, v);
        window.location.reload();
      },
    },
  ];
  if (profile.switches.user) {
    switches.push({
      id: 'user',
      label: 'User',
      value: userId,
      options: (Object.keys(FAKE_USERS) as FakeUserId[]).map((id) => ({
        value: id,
        label: id,
      })),
      onChange: set(COOKIES.USER),
    });
  }
  if (profile.switches.releaseStage) {
    switches.push({
      id: 'release',
      label: 'Release',
      value: stage,
      options: RELEASE_STAGES.map((s) => ({
        value: s,
        label: s,
        title: `Render the site as the ${s} release`,
      })),
      onChange: set(COOKIES.STAGE),
    });
  }

  return (
    <DevtoolsBar
      appId={profileId}
      brandLabel={profile.brandLabel}
      links={profile.links}
      storagePrefix={profile.storagePrefix}
      legacyFoldKeys={profile.legacyFoldKeys}
      user={FAKE_USERS[userId]}
      locale={locale}
      locales={LOCALES}
      defaultLocale={DEFAULT_LOCALE}
      switches={switches}
      slots={{ locale: localeSlot, status: statusSlot }}
      features={profile.features}
      shell={shell}
      insetStart={insetStart}
    />
  );
};
