# Agent guidelines

Wazoo's shared rules are in the
[workspace guide](https://github.com/wazootech/workspace/blob/main/AGENTS.md#code-health-standards).
This repository's own:

- Set up with `bun install`. Before pushing, run `bun run ci`.
- Artwork stays in the browser. Never upload it, log it or add analytics.
- `bun run test:browser` builds the site and tests it in your installed Chrome.
- Show and export only what `cleanSvg` returns, never the uploaded text. When you
  allow a new tag or attribute there, add an attack to
  `test/browser/upload_test.ts`.
- `src/eyes/` runs in the preview and inside every export, so both always match.
  Keep it free of dependencies. Exported files hold an `EyeConfig` for good.
- The site loads nothing from other hosts, and `src/_headers` enforces it.
- The look follows the compact style of
  [`DESIGN.md`](https://wazoo.dev/DESIGN.md). `src/ui/tokens.css` is a copy of
  wazoo.dev's `design-system/tokens.css`: change it there first.
  `src/art/example.svg` is the Wazoo logo: never edit it.
