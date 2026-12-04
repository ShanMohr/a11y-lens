# Permissions

A11Y Lens follows the principle of least privilege. This page lists every permission, why it's
needed and what it allows.

## Required permissions

| Permission  | Why                                                                                                                                                             | Install warning |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `activeTab` | Inspect the current tab after you click the toolbar icon or press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd>. Access ends when the tab moves to another site. | None            |
| `scripting` | Inject A11Y Lens's own content script into a page you've chosen to inspect.                                                                                     | None            |
| `sidePanel` | Show the interface in Chrome's side panel.                                                                                                                      | None            |
| `storage`   | Save your theme locally and remember which tabs you've granted for this browser session.                                                                        | None            |

## Optional permissions

| Permission                                                 | When it's requested                                              | What it allows                                                                                |
| ---------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Host access to a single site, e.g. `https://example.com/*` | When you click **Allow on _site_** or **Always allow on _site_** | Inspecting that site in any tab, including after navigation, until you remove it in Settings. |
| `<all_urls>`                                               | Only if you turn on **Allow on all sites** in Settings           | Inspecting any website without a prompt. Off by default.                                      |

Optional permissions are granted through Chrome's own dialog, and you can review or remove them
in A11Y Lens Settings or at `chrome://extensions`.

## Not requested

- `tabs`: A11Y Lens doesn't need to read the addresses of your other tabs.
- `debugger`: needed only for true `prefers-reduced-motion` emulation. Not used; see
  [issue #22](https://github.com/ShanMohr/a11y-lens/issues/22) for the approach taken instead.
- Network, cookies, history, downloads, identity: none are used.

## Content security policy

```
script-src 'self'; object-src 'self'
```

Extension pages can only run scripts bundled with the extension.
