# Third-party notices

A11Y Lens is released under the MIT License. The packaged extension includes the following
third-party components, each under its own license.

| Component                                                                                                  | Use                                  | License                                                        |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------- |
| [React](https://github.com/facebook/react) and React DOM                                                   | Side panel interface                 | MIT                                                            |
| [Geist Sans and Geist Mono](https://github.com/vercel/geist-font) via [Fontsource](https://fontsource.org) | Interface typefaces, bundled locally | SIL Open Font License 1.1                                      |
| [axe-core](https://github.com/dequelabs/axe-core) 4.14.1 by Deque Systems                                  | Accessibility rules engine           | [Mozilla Public License 2.0](https://www.mozilla.org/MPL/2.0/) |

## axe-core

axe-core is shipped as `vendor/axe.min.js`: the official minified build from the
[`axe-core` npm package](https://www.npmjs.com/package/axe-core), **byte-for-byte unmodified**,
with its copyright and license header intact. Its source code is available at
<https://github.com/dequelabs/axe-core>. MPL-2.0 applies per file, so distributing this
unmodified file alongside A11Y Lens's own MIT-licensed code is permitted.

Development-only tools (Vite, TypeScript, ESLint, Vitest and others) are not distributed in
the extension. Their licenses are listed in `package-lock.json` and each package's metadata.
