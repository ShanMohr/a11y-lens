# Security policy

A11Y Lens runs inside people's browsers and can read the pages they choose to inspect, so we take
security and privacy seriously.

## Supported versions

| Version              | Supported        |
| -------------------- | ---------------- |
| Latest `0.x` release | ✅               |
| Older releases       | ❌ Please update |

## Reporting a vulnerability

**Please don't open a public issue.** Report vulnerabilities privately through
[GitHub private vulnerability reporting](https://github.com/ShanMohr/a11y-lens/security/advisories/new).

Include:

- A description of the issue and its impact
- Steps to reproduce, or a proof of concept
- The A11Y Lens version and browser you tested

You can expect an acknowledgement within 3 working days and an update on next steps within
7 days. Once a fix is released, you'll be credited in the release notes unless you'd prefer not
to be.

## Security design

- **No remote code.** Everything the extension runs is bundled at build time.
- **No network requests.** Page data is processed locally and never transmitted.
- **Least privilege.** No required host permissions; access is granted per site by the user.
- **Validated messaging.** Every message between extension contexts is type-checked at runtime
  and must come from A11Y Lens itself. The content script ignores `window.postMessage`.
- **Not detectable by pages.** Production builds expose no web-accessible resources.
- **Strict CSP** for extension pages: `script-src 'self'; object-src 'self'`.

Details are in [docs/permissions.md](docs/permissions.md) and
[docs/architecture.md](docs/architecture.md).
