# Contributing to A11Y Lens

Thanks for your interest in improving A11Y Lens. This guide covers how to report issues, set up
the project and get a change merged.

By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to contribute

- **Report a bug** with the [bug report form](https://github.com/ShanMohr/a11y-lens/issues/new?template=bug_report.yml).
- **Suggest a feature** with the [feature request form](https://github.com/ShanMohr/a11y-lens/issues/new?template=feature_request.yml).
- **Improve documentation**: typos, unclear steps and missing examples are all welcome fixes.
- **Write code**: look for issues labelled `good first issue` or `help wanted`, or comment on an
  issue to say you'd like to work on it.
- **Test with assistive technology**: reports from screen reader, magnifier, voice control and
  keyboard-only users are especially valuable.

Please report security problems privately; see [SECURITY.md](SECURITY.md).

## Development setup

You need Node.js 22 or later (`.nvmrc` pins the version), npm, Git and Chrome 120+.

```bash
git clone https://github.com/ShanMohr/a11y-lens.git
cd a11y-lens
npm install
npm run dev
```

Then open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select
the `dist/` folder. More detail is in [docs/development.md](docs/development.md).

## Workflow

1. **Start from an issue.** Every change should link to an issue so the reason for it is recorded.
2. **Create a branch** from an up-to-date `main`:
   ```bash
   git switch main && git pull
   git switch -c feat/contrast-picker
   ```
   Prefixes: `feat/`, `fix/`, `docs/`, `chore/`, `test/`, `refactor/`.
3. **Commit in small, meaningful steps** using [Conventional Commits](https://www.conventionalcommits.org):
   ```
   feat(contrast): suggest nearest accessible colour
   fix(panel): keep focus on the active tab after rescanning
   docs: explain optional host permissions
   ```
4. **Run the full check** before pushing. It's what CI runs:
   ```bash
   npm run check
   ```
5. **Open a pull request** using the template. Write `Closes #<issue>` in the description.
6. **CI must pass**, and a maintainer reviews and merges with **Rebase and merge** so each commit
   stays on `main`.

## Code guidelines

- **TypeScript strict mode.** Avoid `any` and non-null assertions; validate anything that crosses
  a context boundary with the guards in `src/core/messaging`.
- **Keep `src/core` pure.** No React and no `chrome.*` calls there, so it stays easy to test.
- **Components** go in `src/sidepanel/components`. Each needs an accessible name, keyboard
  support, a visible focus state and reduced-motion support.
- **Use design tokens** (`src/sidepanel/styles/tokens.css`) rather than raw colours. Any new
  colour pair must be added to `tokens.test.ts`.
- **Privacy:** no network requests, analytics or remote code. New permissions need a clear
  justification in `docs/permissions.md` and in the pull request.
- **Tests:** add or update tests for behaviour changes. Pure logic lives next to its code as
  `*.test.ts`.

## Changelog and releases

Add a line under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) for user-facing changes.
Maintainers cut releases as described in [docs/release-process.md](docs/release-process.md).
