/**
 * `@interdisciplinary/devtools-bar/tailwind`: a Tailwind CSS v3 plugin that
 * themes the bar from the app's theme. (Tailwind v4 apps import
 * `@interdisciplinary/devtools-bar/tailwind.css` instead.)
 *
 *   // tailwind.config.js
 *   import devtoolsBar from '@interdisciplinary/devtools-bar/tailwind';
 *   export default { plugins: [devtoolsBar] };
 *
 * It reads `fontFamily.mono` and, when defined, `colors.devtools.{accent, bg,
 * fg, fgStrong, border}`. A plain plugin object, so the package does not
 * depend on `tailwindcss`.
 */

/** @param {unknown} value */
const fontStack = (value) =>
  Array.isArray(value) ? value.join(', ') : value || undefined;

/** @type {{ handler: (api: { addBase: (styles: object) => void; theme: (path: string) => unknown }) => void }} */
const devtoolsBarPlugin = {
  handler({ addBase, theme }) {
    const vars = {
      '--dtb-font': fontStack(theme('fontFamily.mono')),
      '--dtb-accent': theme('colors.devtools.accent'),
      '--dtb-bg': theme('colors.devtools.bg'),
      '--dtb-fg': theme('colors.devtools.fg'),
      '--dtb-fg-strong': theme('colors.devtools.fgStrong'),
      '--dtb-border': theme('colors.devtools.border'),
    };
    const set = Object.fromEntries(
      Object.entries(vars).filter(([, value]) => typeof value === 'string')
    );
    if (Object.keys(set).length > 0) {
      addBase({ '[data-devtools-bar]': set });
    }
  },
};

export default devtoolsBarPlugin;
