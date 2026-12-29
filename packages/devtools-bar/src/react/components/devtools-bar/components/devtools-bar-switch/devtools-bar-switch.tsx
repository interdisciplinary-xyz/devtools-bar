import {
  DEVTOOLS_BAR_TEST_IDS,
  type DevtoolsBarSwitch as DevtoolsBarSwitchProps,
} from '../../devtools-bar.constants';

/** One host-app setting as a compact segmented control. */
export const DevtoolsBarSwitch = ({
  id,
  label,
  value,
  options,
  onChange,
}: DevtoolsBarSwitchProps) => (
  <div
    role='radiogroup'
    aria-label={label}
    data-testid={DEVTOOLS_BAR_TEST_IDS.SWITCH(id)}
    className='dtb-switch'
  >
    <span className='dtb-tone-dim'>{label}</span>
    <div className='dtb-switch__options'>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type='button'
            role='radio'
            aria-checked={active}
            title={option.title}
            onClick={() => {
              if (!active) {
                onChange(option.value);
              }
            }}
            className='dtb-switch__option'
          >
            {option.label}
          </button>
        );
      })}
    </div>
  </div>
);
