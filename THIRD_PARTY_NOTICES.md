# Third-party notices

A11Y Lens is released under the MIT License. The packaged extension includes the following
third-party components, each under its own license.

| Component                                                                                                  | Use                                  | License                   |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------- |
| [React](https://github.com/facebook/react) and React DOM                                                   | Side panel interface                 | MIT                       |
| [Geist Sans and Geist Mono](https://github.com/vercel/geist-font) via [Fontsource](https://fontsource.org) | Interface typefaces, bundled locally | SIL Open Font License 1.1 |

## Planned

| Component                                                     | Use                        | License                    | Notes                                                                                                                                             |
| ------------------------------------------------------------- | -------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| [axe-core](https://github.com/dequelabs/axe-core) (from v0.2) | Accessibility rules engine | Mozilla Public License 2.0 | MPL-2.0 applies per file. axe-core is bundled unmodified and keeps its license notice, which is compatible with distributing A11Y Lens under MIT. |

Development-only tools (Vite, TypeScript, ESLint, Vitest and others) are not distributed in
the extension. Their licenses are listed in `package-lock.json` and each package's metadata.
