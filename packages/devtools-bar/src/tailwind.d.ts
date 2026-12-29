/** Tailwind CSS v3 plugin: themes the bar from `fontFamily.mono` and `colors.devtools.*`. */
declare const devtoolsBarPlugin: {
  handler: (api: {
    addBase: (styles: object) => void;
    theme: (path: string) => unknown;
  }) => void;
};
export default devtoolsBarPlugin;
