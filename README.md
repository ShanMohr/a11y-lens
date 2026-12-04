<div align="center">

<img src="public/icons/icon.svg" alt="" width="88" height="88">

# A11Y Lens

**An open-source accessibility developer toolkit for Chrome.**<br>
Inspect pages for accessibility issues, check colour contrast and simulate how people with different vision see your work, all in a side panel and all locally in your browser.

[![CI](https://github.com/ShanMohr/a11y-lens/actions/workflows/ci.yml/badge.svg)](https://github.com/ShanMohr/a11y-lens/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/ShanMohr/a11y-lens?include_prereleases&sort=semver&label=release&color=0b7a75)](https://github.com/ShanMohr/a11y-lens/releases)
[![License: MIT](https://img.shields.io/github/license/ShanMohr/a11y-lens?color=0b7a75)](LICENSE)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-15181c?logo=googlechrome&logoColor=white)

[Install](#install) · [Features](#features) · [Roadmap](#roadmap) · [Architecture](docs/architecture.md) · [Contributing](CONTRIBUTING.md) · [Privacy](docs/privacy-policy.md)

</div>

> [!IMPORTANT]
> **A11Y Lens is in early development.** `v0.1` is the foundation release: secure, private access to pages and the interface system. The accessibility scanner, contrast checker and colour vision simulator arrive in `v0.2`. Progress is tracked in [milestones](https://github.com/ShanMohr/a11y-lens/milestones) and on the project board.

<p align="center">
  <img src="docs/media/panel-page-light.png" alt="A11Y Lens side panel in light mode, connected to a page and showing that the site is always allowed" width="300">
  &nbsp;
  <img src="docs/media/panel-settings-dark.png" alt="A11Y Lens settings in dark mode: appearance, site access and about sections" width="300">
</p>

## Why A11Y Lens

Accessibility tools are often either powerful but buried in DevTools, or friendly but vague. A11Y Lens aims for both: a focused side panel that designers, developers and anyone curious can keep open while they browse, with findings explained in plain language and linked to WCAG 2.2.

**Principles**

- **Local only.** No servers, accounts, analytics or tracking. Page content never leaves your browser.
- **Minimal permissions.** No access to any site until you ask. See [permissions](docs/permissions.md).
- **Honest results.** Automated checks catch only part of accessibility issues. A11Y Lens separates confirmed failures from things that need a human, and never claims a page is "WCAG compliant".
- **Accessible itself.** Keyboard operable, screen reader friendly, AA contrast in light and dark themes, reduced motion respected.

## Features

|     | Feature                                                                                                                                 | Status    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 🔐  | **Private, per-site access**: inspect a tab for one visit, allow chosen sites, or opt in to all sites; review and revoke anytime        | ✅ `v0.1` |
| 🎨  | **Design system**: light, dark and system themes; accessible components; tested AA contrast                                             | ✅ `v0.1` |
| 🔎  | **Accessibility scanner**: axe-core powered WCAG 2.2 A/AA checks grouped by severity, with WCAG references, fixes and a heading outline | 🛠 `v0.2`  |
| 📍  | **On-page highlighting**: locate affected elements directly on the page                                                                 | 🛠 `v0.2`  |
| 🌗  | **Contrast checker**: pick elements or pixels, AA/AAA results, accessible colour suggestions, copy HEX/RGB/HSL                          | 🛠 `v0.2`  |
| 👁   | **Colour vision simulator**: protan, deutan, tritan (-opia and -anomaly) and achromatopsia                                              | 🛠 `v0.2`  |
| ⌨️  | **Keyboard inspector**: tab-order map, focus indicator and reachability checks                                                          | 📋 `v0.3` |
| 🔍  | **Visual simulations**: blur, reduced contrast, low vision, 200% text, reduced motion tools                                             | 📋 `v0.3` |
| 📊  | **Reports**: filter findings, export JSON and CSV                                                                                       | 📋 `v0.3` |

✅ released · 🛠 in progress · 📋 planned

## Install

### From a GitHub Release

1. Download `a11y-lens-<version>.zip` from the [latest release](https://github.com/ShanMohr/a11y-lens/releases) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped folder.
4. Pin A11Y Lens from the puzzle-piece menu, then click its icon (or press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd>) on any page.

A Chrome Web Store listing is planned for `v1.0`.

### Requirements

Chrome or another Chromium browser, version 120 or later.

## Using A11Y Lens

1. Open a website and click the A11Y Lens icon. The side panel opens and connects to the page for this visit.
2. To keep access while you navigate a site, choose **Always allow on _site_**.
3. Manage allowed sites, theme and the keyboard shortcut under **Settings**.

Chrome doesn't let extensions run on some pages (Chrome settings, the new tab page, the Chrome Web Store). A11Y Lens tells you when that's the case.

## Development

```bash
git clone https://github.com/ShanMohr/a11y-lens.git
cd a11y-lens
npm install
npm run dev      # builds to dist/ and watches for changes
```

Load `dist/` with **Load unpacked** in `chrome://extensions`. Full instructions, scripts and troubleshooting are in [docs/development.md](docs/development.md).

| Script            | What it does                                                 |
| ----------------- | ------------------------------------------------------------ |
| `npm run dev`     | Development build with hot reload                            |
| `npm run build`   | Production build in `dist/`                                  |
| `npm run check`   | Lint, formatting, type check, tests and build (what CI runs) |
| `npm test`        | Unit and component tests (Vitest)                            |
| `npm run package` | Zip `dist/` into `release/`                                  |

**Stack:** TypeScript · React · Vite + CRXJS · Chrome Manifest V3 (Side Panel, Scripting, Permissions APIs) · axe-core · Vitest + Testing Library · Playwright · ESLint + Prettier · GitHub Actions.

## Roadmap

| Milestone                                                                    | Focus                                                                      |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [`v0.1.0` Foundation](https://github.com/ShanMohr/a11y-lens/milestone/1)     | Tooling, CI, extension architecture, permissions, messaging, design system |
| [`v0.2.0` MVP](https://github.com/ShanMohr/a11y-lens/milestone/2)            | Scanner, highlighting, contrast checker, colour vision simulator           |
| [`v0.3.0` Advanced](https://github.com/ShanMohr/a11y-lens/milestone/3)       | Keyboard inspector, visual simulations, filtering, export                  |
| [`v0.4.0` QA](https://github.com/ShanMohr/a11y-lens/milestone/4)             | End-to-end tests, manual a11y audit, performance, security review          |
| [`v1.0.0` Public release](https://github.com/ShanMohr/a11y-lens/milestone/5) | Docs, media, release builds, Chrome Web Store preparation                  |

## Known limitations

- Chrome blocks extensions on internal pages, the Chrome Web Store and its built-in PDF viewer.
- Scans cover the top document and open shadow DOM. Content inside iframes isn't scanned or highlighted yet.
- Without **Always allow**, access ends when the tab moves to another site; click the icon again to continue.
- Simulations (from `v0.2`) are approximations and cannot represent any individual's experience of disability.
- Automated testing finds only some accessibility issues. Manual testing with real assistive technology is still essential.

## Contributing

Bug reports, ideas and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md). Please report security issues privately as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Shannon Mohr. Third-party components and their licenses are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
