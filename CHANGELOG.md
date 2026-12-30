# Changelog

All notable changes to this project will be documented in this file.

## 0.1.0 (2026-12-30)


### Features

* **bar:** expose data-rows and keep the spacer while folded ([c825d42](https://github.com/interdisciplinary-xyz/devtools-bar/commit/c825d42db73991b5d2703f821094a56146ff6612))
* **bar:** unified @interdisciplinary/devtools-bar package ([50ee2e4](https://github.com/interdisciplinary-xyz/devtools-bar/commit/50ee2e4f1e2a7da9f1ecea8488f8316324e4f956))
* **docs:** documentation site for GitHub Pages ([bd5e53c](https://github.com/interdisciplinary-xyz/devtools-bar/commit/bd5e53ce76e7bcda0c45cb5ca59cbf24c431daef))
* **package:** integrations for Next.js, Payload, Tailwind and GraphQL ([e405459](https://github.com/interdisciplinary-xyz/devtools-bar/commit/e405459e9f70568e88ef50046844d4403c66810e))
* **playground:** next app that exercises every bar feature ([187d1f3](https://github.com/interdisciplinary-xyz/devtools-bar/commit/187d1f3f25e339b948fe2d34f7adb343082ba477))
* **react:** list the links in the panel's menu instead of a page ([32ef517](https://github.com/interdisciplinary-xyz/devtools-bar/commit/32ef517db00eb7b42432b66f21fb02aa6b1c3e96))
* **react:** mark links whose page this app doesn't have ([9bad84c](https://github.com/interdisciplinary-xyz/devtools-bar/commit/9bad84c128be929ac643a117401102ab9f0eb1bd))
* **react:** open the API page on the route map, its first tab ([5f51f56](https://github.com/interdisciplinary-xyz/devtools-bar/commit/5f51f56d1107910bf5a17b37f7c2872c4e25d71b))
* **react:** replace the bottom bar with a floating launcher and panel ([4e4e099](https://github.com/interdisciplinary-xyz/devtools-bar/commit/4e4e0994baf8d4d77c550bc3dbfbb1749681293a))
* **react:** suggest request improvements in place of the live request list ([d4ccdac](https://github.com/interdisciplinary-xyz/devtools-bar/commit/d4ccdacf699e611e0605df8ed0302c0e1f380ee2))
* **react:** take the route map's routes from /sitemap.xml without the node half ([182ff76](https://github.com/interdisciplinary-xyz/devtools-bar/commit/182ff76445478d3c9031eddd68c400e45795023c))
* **react:** understand GraphQL requests in the request log and suggestions ([b231bb8](https://github.com/interdisciplinary-xyz/devtools-bar/commit/b231bb80f323585b047e5a0bc8b55de4c15c2955))
* **tools:** tell on-demand chunks from up-front ones in check-not-shipped ([5261e2b](https://github.com/interdisciplinary-xyz/devtools-bar/commit/5261e2be5adaf6e7427e8400baba3a447c08bc33))


### Bug Fixes

* **bar:** exact 44/80px height and a usable main row at 320px ([2b1998f](https://github.com/interdisciplinary-xyz/devtools-bar/commit/2b1998fd04f080c084f8c0cbab43c27d1bdb8bb0))
* **bar:** honour extraLocalHostnames on the client too ([6d6018e](https://github.com/interdisciplinary-xyz/devtools-bar/commit/6d6018e25e8bcf5ab8ec24f6196c93e5321c5768))
* **bar:** keep the route map under the host's storage prefix ([02dbe83](https://github.com/interdisciplinary-xyz/devtools-bar/commit/02dbe83fd570dc8816d079a767edf94203a1c247))
* **bar:** never clip slots, keep the fold button and links on screen ([2dc6e74](https://github.com/interdisciplinary-xyz/devtools-bar/commit/2dc6e74307fd6f15ed521287f5c978a41dbce0ab))
* **bar:** ship protocol.d.ts so consumers can typecheck the package ([b9fcf8a](https://github.com/interdisciplinary-xyz/devtools-bar/commit/b9fcf8a4aa1fa0c25a527545f8e108bf9b806d51))
* **docs:** base path on Markdown links, and close the phone menu on navigation ([b7b6fd0](https://github.com/interdisciplinary-xyz/devtools-bar/commit/b7b6fd0e9b713b03e7d90b4a28a5d91bff1c67de))
* **gate:** parse Host strictly and accept only the node half's token ([04b8dd1](https://github.com/interdisciplinary-xyz/devtools-bar/commit/04b8dd1470cfaf1668851a2f3939efd76b897822))
* **next:** drop import 'server-only' from the gate entry point ([d5d36cd](https://github.com/interdisciplinary-xyz/devtools-bar/commit/d5d36cd87ed92212dffad4f6f7f7b404f91843ac))
* **node:** install nothing outside development and test the node half ([4449978](https://github.com/interdisciplinary-xyz/devtools-bar/commit/4449978488b682db09f3b92d3dcd899315fc3edc))
* **node:** only local self-fetches may name the page in x-dev-page ([5a4f3d8](https://github.com/interdisciplinary-xyz/devtools-bar/commit/5a4f3d8236f72149ab3d56cb6847494f16277f34))
* **package:** address the review of the package ([88a6942](https://github.com/interdisciplinary-xyz/devtools-bar/commit/88a694270c237fd5c0cdc5cb50015e420b04359b))
* **package:** address the review of the stack integrations ([f24005d](https://github.com/interdisciplinary-xyz/devtools-bar/commit/f24005da2f4f248d632ea93f7e69a3b400aa55c2))
* **package:** app-neutral copy, test-free tarball and the pnpm path spec ([165af84](https://github.com/interdisciplinary-xyz/devtools-bar/commit/165af844d717edf230c82f9c96b283253a720e1d))
* **package:** make dist/ load in plain Node ESM, not only in bundlers ([840f1bd](https://github.com/interdisciplinary-xyz/devtools-bar/commit/840f1bd2b354b6777fbaed82e9066a0d40dcdef9))
* **playground:** bind to loopback, same-origin redirect, lazy stylesheet ([55a9e82](https://github.com/interdisciplinary-xyz/devtools-bar/commit/55a9e82b38896d9897954a1010370ef8d788915e))
* **tools:** local-only files under names git never tracked ([8870fef](https://github.com/interdisciplinary-xyz/devtools-bar/commit/8870fef4c722195e9ed8454a3e314d2fb49f1ef5))


### Refactoring

* **playground:** stack presets instead of per-app profiles ([1b49f94](https://github.com/interdisciplinary-xyz/devtools-bar/commit/1b49f94743862795ace38f46299264366eb3f234))


### Documentation

* add ADR 0002 and the plan for the floating launcher ([b81d84a](https://github.com/interdisciplinary-xyz/devtools-bar/commit/b81d84a18d53aa0aa301e18f14fb415ce2947e35))
* **images:** before and after screenshots for the v0.1.0 pull request ([f2d2878](https://github.com/interdisciplinary-xyz/devtools-bar/commit/f2d28785ea99718629d536f80b5afefbfd06103d))
* **images:** screenshots of v0.1.0 for the scope pull request ([720230f](https://github.com/interdisciplinary-xyz/devtools-bar/commit/720230f619fbe7fd1bfc7b0afc3ad3635838026e))
* **images:** the bar from the npm tarball in a fresh Tailwind 4 app ([070de19](https://github.com/interdisciplinary-xyz/devtools-bar/commit/070de19aac6166693040d3a07c81dea61da8dd32))
* license under MIT and add the community files ([e0afab3](https://github.com/interdisciplinary-xyz/devtools-bar/commit/e0afab35e8d6a079a3fb193cdf18d625f86ba8f6))
* link the documentation site from both readmes and the npm homepage ([23ff21f](https://github.com/interdisciplinary-xyz/devtools-bar/commit/23ff21f0fb5e1fb52e51d693aedbf624e94b95fe))
* make the package README the repository's front page ([a95ddb9](https://github.com/interdisciplinary-xyz/devtools-bar/commit/a95ddb9adc938a56dbf53827eed20a0ac95e6017))
* **package:** add a README for @interdisciplinary/devtools-bar ([1d64205](https://github.com/interdisciplinary-xyz/devtools-bar/commit/1d64205d4f85b246b32d118ede6a3957c49d2368))
* **plans:** design the floating launcher that replaces the bottom bar ([6b19a8a](https://github.com/interdisciplinary-xyz/devtools-bar/commit/6b19a8ad6dd13341243533d78c1e665c4e72bcb0))
* present the package for the stack, with its integrations ([20cd0e8](https://github.com/interdisciplinary-xyz/devtools-bar/commit/20cd0e8c06f9e7b88fa114b34a1fb2bdc64dc6e8))
* **readme:** describe the repository as public, and the new tooling ([7ccd0a2](https://github.com/interdisciplinary-xyz/devtools-bar/commit/7ccd0a2f1a212d36493491f0212b3cb16b70ba10))
* **release:** add the v0.1.0 qa record for e05b7fe ([305d4a3](https://github.com/interdisciplinary-xyz/devtools-bar/commit/305d4a31fcc48c344b6212e3579c3a12a253993f))
* sync the contract and ADR 0001 with v0.1.0 ([dfc9f99](https://github.com/interdisciplinary-xyz/devtools-bar/commit/dfc9f995cd3d373f23deaf1bf40677549fec4566))


### CI/CD

* run QA locally and report it as commit statuses, with no GitHub Actions ([e3a03da](https://github.com/interdisciplinary-xyz/devtools-bar/commit/e3a03da2cf08dedd7e4e960e68b5249e55476064))
