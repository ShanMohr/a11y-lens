# Development setup

## Prerequisites

| Tool                  | Version                    | Check              |
| --------------------- | -------------------------- | ------------------ |
| Node.js               | 22 or later (see `.nvmrc`) | `node -v`          |
| npm                   | comes with Node            | `npm -v`           |
| Git                   | any recent                 | `git --version`    |
| Chrome                | 120 or later               | `chrome://version` |
| GitHub CLI (optional) | any recent                 | `gh --version`     |

On macOS with Homebrew: `brew install node git gh`.

Recommended VS Code extensions (suggested automatically): ESLint and Prettier.

## First run

```bash
git clone https://github.com/ShanMohr/a11y-lens.git
cd a11y-lens
npm install
npm run dev
```

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select the `dist/` folder.
4. Pin A11Y Lens from the puzzle-piece menu and click it on any website.

`npm run dev` keeps running and rebuilds when you save. Side panel changes hot-reload. After
changing the manifest or service worker, click the reload icon on the A11Y Lens card in
`chrome://extensions`.

## Scripts

| Command                           | Purpose                                            |
| --------------------------------- | -------------------------------------------------- |
| `npm run dev`                     | Development build with hot reload                  |
| `npm run build`                   | Production build into `dist/`                      |
| `npm run lint`                    | ESLint (TypeScript, React Hooks, jsx-a11y)         |
| `npm run format` / `format:check` | Prettier write / verify                            |
| `npm run typecheck`               | TypeScript, no emit                                |
| `npm test` / `test:watch`         | Vitest once / in watch mode                        |
| `npm run coverage`                | Tests with a coverage report in `coverage/`        |
| `npm run package`                 | Zip `dist/` into `release/a11y-lens-<version>.zip` |
| `npm run check`                   | Everything CI runs, in order                       |

## Project structure

```
src/
├── manifest.ts         Manifest V3 definition (version comes from package.json)
├── background/         Service worker: panel opening, access tracking, injection
├── content/            Content script injected into inspected pages
├── core/               Pure TypeScript shared everywhere (protocol, guards, colour, tabs)
└── sidepanel/          React app: components/, features/, hooks/, lib/, styles/
public/icons/           Extension icon (icon.svg source + PNG sizes)
scripts/                Packaging and release helpers
docs/                   Architecture, permissions, privacy, guides
```

## Debugging

- **Side panel:** right-click inside the panel → **Inspect**.
- **Service worker:** `chrome://extensions` → A11Y Lens → **service worker** link.
- **Content script:** open the page's DevTools; in the Console, choose the A11Y Lens context
  from the context dropdown.

## Troubleshooting

- **"Could not establish connection" errors after rebuilding:** reload the extension, then
  reload the page you're inspecting.
- **Panel says "Inspect this tab" after you click the icon:** the page is probably one Chrome
  protects (settings, Web Store, PDF viewer).
