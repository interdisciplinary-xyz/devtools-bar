import 'server-only';

import { explainDevtoolsBarGate } from '@interdisciplinary/devtools-bar/next';
import type { DevtoolsBarShell } from '@interdisciplinary/devtools-bar/react';

import { AssistStatus } from './assist-status';
import { DevtoolsBarLazy } from './devtools-bar-lazy';
import { DropUpLocaleSwitcher } from './drop-up-locale-switcher';
import { LocaleSwitcher } from './locale-switcher';
import { readPlaygroundState } from './state';

/**
 * The ONE place a shell decides whether the bar renders (respect.click's
 * `DevBarSlot`, youdesc's `AdminDevBar`). Mounted by every shell's layout,
 * including the fake Payload `/admin`, which has its own chrome.
 */
export async function DevtoolsBarMount({
  shell,
  insetStart,
}: {
  shell: DevtoolsBarShell;
  insetStart?: string;
}) {
  const state = await readPlaygroundState();
  const gate = await explainDevtoolsBarGate({
    ...state.profile.gate,
    isTest: process.env.PLAYGROUND_TEST === '1',
  });
  if (!gate.render) {
    return null;
  }
  return (
    <DevtoolsBarLazy
      profileId={state.profileId}
      userId={state.userId}
      stage={state.stage}
      locale={state.locale}
      shell={shell}
      insetStart={insetStart}
      // Server components, pre-rendered and slotted in (youdesc pattern).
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
  );
}
