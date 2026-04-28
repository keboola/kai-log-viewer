# kai-log-viewer

A static, single-page web app for browsing kai-agent's Pino JSON-lines logs.

- **No server, no daemon.** Build once with Vite, then open the resulting `dist/index.html`
  directly in a browser, or visit the hosted GitHub Pages URL.
- **Logs never leave your machine.** Files are parsed entirely client-side.

## Features

- Color-coded level badges (`trace` / `debug` / `info` / `warn` / `error` / `fatal`).
- Human-readable timestamps; full ISO + Unix ms in the detail panel.
- Virtualised table — handles multi-MB logs without freezing.
- Free-text search across `message` and `extra` keys/values.
- Multi-select level filters with per-level counts.
- One-click "filter to this value" on any extra field (e.g. scope to a single `chatId`).
- Click any row → detail panel with full extras, process metadata, and raw JSON.
- **Live tail** (Chromium-only): poll a file via the File System Access API and append new
  lines as the kai-agent dev server writes them.
- Drag & drop ingestion anywhere on the page.

## Use

### Hosted

Visit `https://<org>.github.io/kai-log-viewer/` and drop a `kai-agent.YYYY-MM-DD.N.log` file
onto the page.

### Local

```bash
yarn install
yarn build
open dist/index.html      # macOS
# or: xdg-open dist/index.html (Linux), start dist/index.html (Windows)
```

The built page works from `file://` — no `yarn preview`, no dev server needed.

### Live tail

In Chrome, Edge, or Arc: click **Live tail**, pick the active log file (e.g.
`apps/kai-agent/logs/kai-agent.2026-04-28.1.log`), grant read permission once, and new lines
will appear within ~1 second of being written. Auto-scroll keeps the latest entries visible
when you're at the bottom; click any row to pause auto-scroll and inspect.

Live tail is unavailable on Safari and Firefox (the API isn't shipped). Drag-and-drop the file
to take a snapshot instead.

## Development

```bash
yarn dev          # local dev server (only useful while modifying the viewer itself)
yarn build        # produce static dist/
yarn type-check   # tsc --noEmit
```

## Stack

Vanilla TypeScript + Vite + Tailwind 4. Zero framework runtime.

## License

MIT.
