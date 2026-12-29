import { DevtoolsBarSwitch } from '../../../devtools-bar/components/devtools-bar-switch';
import type { DevtoolsBarSwitch as DevtoolsBarSwitchProps } from '../../../devtools-bar/devtools-bar.constants';

/** The host's settings, one segmented control per line. */
export const PanelSwitches = ({
  switches,
}: {
  switches: readonly DevtoolsBarSwitchProps[];
}) => (
  <div className='dtb-switches'>
    {switches.map((item) => (
      <DevtoolsBarSwitch key={item.id} {...item} />
    ))}
  </div>
);
