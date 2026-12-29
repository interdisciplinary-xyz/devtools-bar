/**
 * `@interdisciplinary/devtools-bar/next`: the server-side render gate, as a
 * function and as a component. `withDevtoolsBar` for next.config lives in
 * `./next/config`, which Node can load without compiling anything.
 */
export {
  DevtoolsBarGate,
  type DevtoolsBarGateProps,
} from './devtools-bar-gate';
export {
  decideDevtoolsBar,
  type DevtoolsBarGateDecision,
  type DevtoolsBarGateInput,
  type DevtoolsBarGateMode,
  type DevtoolsBarGateOptions,
  type DevtoolsBarLocalClientCheck,
} from './gate';
export {
  explainDevtoolsBarGate,
  shouldRenderDevtoolsBar,
} from './should-render-devtools-bar';
