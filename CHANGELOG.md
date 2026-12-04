# Changelog

All notable changes to A11Y Lens are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Versions below `1.0.0` are
pre-releases: features and behaviour may change between minor versions.

## [Unreleased]

### Added

- **Accessibility scanner** powered by axe-core 4.14.1: runs WCAG 2.0–2.2 A/AA rules and best
  practices on the current page, including open shadow DOM, in your browser (#11).
- **Scan results**: a summary by severity, issues grouped Critical → Minor with WCAG criteria
  and levels, plain-language fixes, Understanding WCAG and rule links, and a separate "Needs
  review" section. Best practices are labelled as such. Completion is announced to screen
  readers, and focus moves to the results (#14).
- **On-page highlighting** of affected elements and headings, drawn in an isolated overlay
  that follows scrolling and respects reduced motion (#15).
- **Heading outline** showing the page's structure with skipped levels, empty headings and
  extra H1s marked for review (#13).
- Results are marked out of date when the page changes after a scan (#14).
- Findings model with a WCAG 2.2 success criteria reference (#12).
- Colour library for the contrast checker: parses every CSS colour format Chrome reports
  (including OKLCH, Lab and Display P3), evaluates WCAG AA/AAA for text and non-text, composites
  translucent colours, and suggests the nearest accessible colour while keeping its hue (#16).

## [0.1.0] - 2026-12-04

Foundation release. A11Y Lens can connect to pages securely and privately; accessibility
features arrive in 0.2.0.

### Added

- Manifest V3 extension with Chrome Side Panel interface, opened from the toolbar icon or
  <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd> (#4).
- Per-site access model: one-visit access via `activeTab`, "Always allow" per site, optional
  all-sites access, and a Settings list to review and revoke sites (#5).
- Clear explanations for pages Chrome never lets extensions inspect (#4).
- Typed message protocol with runtime validation and sender checks between side panel,
  service worker and content script (#6).
- On-demand content script with two-way connection check and double-injection guard (#6).
- Design tokens, light/dark/system themes, and accessible Button, Tabs, Switch, Slider, Badge
  and Callout components; token contrast verified against WCAG AA by tests (#7).
- A11Y Lens icon and wordmark (#8).
- CI (lint, formatting, type check, tests with coverage, build) and a tag-triggered release
  workflow that publishes the extension zip to GitHub Releases (#3, #10).
- Project documentation, privacy policy, community files, and issue and pull request
  templates (#9).

### Security

- No required host permissions; site access is optional and requested at runtime.
- Production builds expose no `web_accessible_resources`, so websites cannot detect the
  extension.
- Strict extension-page content security policy (`script-src 'self'`).

[Unreleased]: https://github.com/ShanMohr/a11y-lens/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/ShanMohr/a11y-lens/releases/tag/v0.1.0
