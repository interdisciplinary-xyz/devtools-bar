/**
 * `@interdisciplinary/devtools-bar/react`: the unified developer bar with
 * its API logger (live requests + route map).
 *
 * Render it only where `shouldRenderDevtoolsBar()` (`./next`) said yes.
 * Everything app-specific is a prop; see `DevtoolsBarProps`.
 */
export { DevtoolsBar } from './components/devtools-bar';
export {
  DEFAULT_BREAKPOINTS,
  DEVTOOLS_BAR_TEST_IDS,
  DEVTOOLS_BAR_Z_INDEX,
  type DevtoolsBarFeatures,
  type DevtoolsBarLegacyFoldKey,
  type DevtoolsBarLink,
  type DevtoolsBarProps,
  type DevtoolsBarShell,
  type DevtoolsBarSwitch,
  type DevtoolsBarUser,
} from './components/devtools-bar/devtools-bar.constants';
export { isLocalHostname } from './utils/is-local-hostname';
