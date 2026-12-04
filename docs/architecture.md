# Architecture

A11Y Lens is a Chrome Manifest V3 extension made of four parts that communicate only through a
typed, validated message protocol.

```mermaid
flowchart LR
    subgraph Chrome
      P["Side panel<br/><sub>React UI</sub>"]
      W["Service worker<br/><sub>tabs, access, injection</sub>"]
    end
    subgraph Page["Inspected page (isolated world)"]
      C["Content script<br/><sub>injected on demand</sub>"]
    end
    K["src/core<br/><sub>pure TypeScript:<br/>protocol, guards, colour, tabs</sub>"]

    P -- "WorkerRequests<br/>context/get · page/connect" --> W
    W -- "WorkerEvents<br/>context/changed" --> P
    W -- "scripting.executeScript" --> C
    W -- "ContentRequests<br/>content/ping" --> C
    K -.-> P & W & C
```

## Parts

| Part               | Location         | Responsibilities                                                                                                                                                      |
| ------------------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Side panel**     | `src/sidepanel`  | The whole interface. Talks to Chrome only through `lib/extension.ts`.                                                                                                 |
| **Service worker** | `src/background` | Opens the panel, tracks each tab's access level, injects the content script, broadcasts tab changes.                                                                  |
| **Content script** | `src/content`    | Runs inside the inspected page's isolated world. From v0.2 it runs scans, draws highlights and applies simulations.                                                   |
| **Core**           | `src/core`       | Framework-free logic shared by every context: message protocol and guards, tab classification, colour maths. No `chrome.*` and no React, so it's fully unit-testable. |

## Access model

Chrome only shares a tab with an extension when it has host access. A11Y Lens asks for none at
install time. The service worker classifies every tab into one of five access levels
(`src/core/tabs/tab-context.ts`):

```mermaid
stateDiagram-v2
    [*] --> unknown: tab URL hidden
    unknown --> temporary: user clicks icon or presses Alt+Shift+A
    unknown --> restricted: clicked, but Chrome still hides the page
    none --> granted: "Allow on site"
    temporary --> granted: "Always allow on site"
    temporary --> unknown: tab navigates to another site
    granted --> none: user removes the site
```

- **temporary** comes from `activeTab`. The worker records the granted origin in
  `chrome.storage.session` so it survives service worker restarts.
- **granted** comes from `chrome.permissions.request` for that site's pattern, made from a click
  in the panel (Chrome requires a user gesture). Clicks inside the side panel don't grant
  `activeTab`, which is why the panel asks for a site permission instead.
- **restricted** pages (Chrome internal pages, the Web Store, other extensions) can never be
  inspected; the panel explains why.

The panel opens the side panel itself from `action.onClicked` rather than using
`openPanelOnActionClick`, so that one click both opens the panel and grants `activeTab`.

## Messaging

All messages share an envelope:

```ts
{ channel: 'a11y-lens', v: 1, type: 'page/connect', payload: { tabId: 42 } }
```

- **Typed:** `WorkerRequests`, `ContentRequests` and `WorkerEvents` in
  `src/core/messaging/protocol.ts` map every message type to its payload and response, so
  `requestWorker('page/connect', { tabId })` is checked end to end by TypeScript.
- **Validated:** types vanish at runtime, so every receiver runs a guard
  (`src/core/messaging/guards.ts`) that rejects unknown types, wrong versions, extra fields and
  malformed IDs. Responses are validated too.
- **Trusted senders only:** listeners ignore messages whose `sender.id` isn't A11Y Lens. The
  manifest has no `externally_connectable`, and the content script never listens to
  `window.postMessage`, so web pages cannot drive the extension.
- **Results, not exceptions:** handlers return `{ ok: true, data }` or
  `{ ok: false, error: { code, message } }` so the UI can show specific, recoverable errors.

## Scanning

```mermaid
sequenceDiagram
    participant P as Side panel
    participant W as Service worker
    participant C as Content script
    P->>W: page/scan { tabId }
    W->>C: content/ping (inject content script if missing)
    W->>C: inject vendor/axe.min.js if window.axe is missing
    W->>C: scan/run
    C->>C: axe.run(document) + headingOutline(document)
    C->>C: normalizeAxe() → ScanReport
    C-->>W: { report, outline }
    W-->>P: validated ScanResult
    C--)P: page/changed (later, if the DOM changes)
```

- **axe-core** is shipped unmodified as `vendor/axe.min.js` and injected only when a scan is
  requested, into the content script's isolated world, so page scripts can't tamper with it.
- **Normalisation happens in the page**, so only the compact findings model crosses the
  message boundary, never live DOM references.
- **Validation:** the worker and panel check the scan result's structure, including that every
  link is `https://`, before rendering it, because the content script runs in the page's process.
- **Highlighting** (`content/overlay/highlighter.ts`) draws outlines in a closed shadow root on
  a custom element with `pointer-events: none`, positioned with `getBoundingClientRect` and
  updated on scroll and resize.
- **Staleness** (`content/watch.ts`) counts DOM mutations after a scan, ignoring the overlay,
  and sends one `page/changed` event after a quiet period.

## Content script injection

The content script is built as a single self-contained IIFE (`?script&iife` import in the
worker) and injected only when needed, with `chrome.scripting.executeScript`. Before injecting,
the worker pings the page; a version marker on `window` (isolated world) prevents double
registration. Production builds strip `web_accessible_resources`, which the injection doesn't
need, so pages can't detect the extension.

## Side panel

- `App.tsx` renders the header and top-level tabs (`Page`, `Settings`).
- `hooks/useTabContext.ts` tracks the active tab of the panel's own window, reacting to worker
  events and permission changes. `usePageConnection` connects to the page whenever the tab, URL
  or access level changes.
- `components/` is the accessible UI kit; `styles/tokens.css` holds design tokens. See
  [brand.md](brand.md).

## Build

Vite with the CRXJS plugin builds the manifest (`src/manifest.ts`), the panel, the worker and
the content script into `dist/`. TypeScript runs in strict mode with
`noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.

## Testing

| Layer                 | Tooling                                         | Where                                 |
| --------------------- | ----------------------------------------------- | ------------------------------------- |
| Core logic and guards | Vitest                                          | `src/core/**/*.test.ts`               |
| Components and hooks  | Vitest + Testing Library (jsdom)                | `src/sidepanel/**/*.test.tsx`         |
| Design-token contrast | Vitest reading `tokens.css`                     | `src/sidepanel/styles/tokens.test.ts` |
| Extension end to end  | Playwright with the built extension (v0.4, #25) | `tests/e2e`                           |

## Planned additions

- **v0.2 (remaining):** contrast checker interface, colour vision simulation through SVG
  `feColorMatrix`.
- **v0.3:** keyboard inspection, visual simulations, report filtering and export.
