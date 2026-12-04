# Brand

## Mark

<img src="../public/icons/icon.svg" alt="A11Y Lens icon" width="96">

A dashed **focus ring** surrounds a lens split into **light and dark halves**: focus and
contrast, the two things A11Y Lens helps you see. Source: `public/icons/icon.svg`. PNGs at 16,
32, 48 and 128 px are rendered from it:

```bash
for s in 16 32 48 128; do rsvg-convert -w $s -h $s public/icons/icon.svg -o public/icons/icon-$s.png; done
```

At 16–48 px the dashes merge into a solid ring, which keeps the icon legible in the toolbar.

## Wordmark

**A11Y** in bold followed by **Lens** in regular weight and secondary colour, set in Geist Sans.

## Colour

| Role                  | Light           | Dark          |
| --------------------- | --------------- | ------------- |
| Background            | `#F7F6F2` paper | `#0E1013` ink |
| Surface               | `#FFFFFF`       | `#15181C`     |
| Text                  | `#15181C`       | `#ECEEF1`     |
| **Accent: Lens Teal** | `#0B7A75`       | `#3DD6C6`     |

Severity colours (critical, serious, moderate, minor) are tuned per theme. Every text/surface
pair is verified to meet WCAG AA in `src/sidepanel/styles/tokens.test.ts`. Severity is never
communicated by colour alone: it always comes with a text label.

## Type

- **Geist Sans** for the interface; **Geist Mono** for code, selectors and colour values.
- Both are bundled with the extension (SIL Open Font License), never loaded from the web.

## Voice

Plain, specific and calm. Explain what's wrong, who it affects and how to fix it. Never shame,
never overclaim: automated results "may" or "appear to"; only people can confirm conformance.
