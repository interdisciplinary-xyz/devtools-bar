import 'server-only';

import { DevtoolsBarGate } from '@interdisciplinary/devtools-bar/next';
import type { DevtoolsBarShell } from '@interdisciplinary/devtools-bar/react';

import { AssistStatus } from './assist-status';
import { DevtoolsBarLazy } from './devtools-bar-lazy';
import { DropUpLocaleSwitcher } from './drop-up-locale-switcher';
import { LocaleSwitcher } from './locale-switcher';
import { readPlaygroundState } from './state';

/**
 * The ONE place the site and app shells decide whether the bar renders.
 * The fake Payload `/admin` mounts the package's `DevtoolsBarAdmin` instead
 * (see `app/admin/layout.tsx`),
 * with the same preset's gate.
 */
export async function DevtoolsBarMount({ shell }: { shell: DevtoolsBarShell }) {
  const state = await readPlaygroundState();
  return (
    <DevtoolsBarGate
      {...state.profile.gate}
      isTest={process.env.PLAYGROUND_TEST === '1'}
    >
      <DevtoolsBarLazy
        profileId={state.profileId}
        userId={state.userId}
        stage={state.stage}
        locale={state.locale}
        shell={shell}
        // Server components, pre-rendered and slotted in.
        localeSlot={
          state.profile.slots.locale === 'drop-up' ? (
            <DropUpLocaleSwitcher locale={state.locale} />
          ) : state.profile.slots.locale ? (
            <LocaleSwitcher locale={state.locale} />
          ) : null
        }
        statusSlot={
          state.profile.slots.status ? (
            <AssistStatus wide={state.profile.slots.status === 'wide'} />
          ) : null
        }
      />
    </DevtoolsBarGate>
  );
}
