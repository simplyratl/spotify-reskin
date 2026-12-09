# reskin studio

A local Next.js app for designing spotify-reskin themes. It runs on
`127.0.0.1:4321` and drives the `reskin` CLI in `../bin/reskin` (override with
`RESKIN_BIN`); the CLI does all validation, CSS generation and patching.

```bash
make -C .. build
pnpm install
pnpm dev
```

- `src/components/studio/studio.tsx`: theme rack, drafts, undo/redo, save, apply, import/export
- `src/components/studio/preview.tsx`: schematic Spotify window; element ids match `internal/theme/layout.go`
- `src/components/studio/inspector.tsx`: Colours, Layout, Hide, Backdrop, Type and Code tabs
- `src/lib/theme.ts`: palette resolution (mirrors the Go generator), import/export format
- `src/app/api/*`: thin routes over the CLI
- `src/proxy.ts`: rejects requests that don't come from this computer and this page

Set `SPOTIFY_RESKIN_HOME` to keep themes in a different folder while testing.
