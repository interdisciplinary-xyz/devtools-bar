import 'server-only';

import { cookies } from 'next/headers';

import {
  COOKIES,
  DEFAULT_LOCALE,
  FAKE_USERS,
  LOCALES,
  PROFILES,
  RELEASE_STAGES,
  toProfileId,
  toUserId,
} from './profiles';

/** The playground's fake "app state", all in cookies so a refresh re-runs server gates. */
export async function readPlaygroundState() {
  const c = await cookies();
  const profileId = toProfileId(c.get(COOKIES.PROFILE)?.value);
  const userId = toUserId(c.get(COOKIES.USER)?.value);
  const stageRaw = c.get(COOKIES.STAGE)?.value;
  const stage = (RELEASE_STAGES as readonly string[]).includes(stageRaw ?? '')
    ? (stageRaw as (typeof RELEASE_STAGES)[number])
    : 'beta';
  const localeRaw = c.get(COOKIES.LOCALE)?.value;
  const locale = (LOCALES as readonly string[]).includes(localeRaw ?? '')
    ? (localeRaw as string)
    : DEFAULT_LOCALE;
  return {
    profileId,
    profile: PROFILES[profileId],
    userId,
    user: FAKE_USERS[userId],
    stage,
    locale,
  };
}
