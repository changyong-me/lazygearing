# LazyGearing

Forza Horizon gear ratio calculator for quickly generating gearbox ratios and shift RPMs.

## Scripts

- `pnpm dev` starts the Vite development server.
- `pnpm lint` runs Biome checks.
- `pnpm format` formats files with Biome.
- `pnpm typecheck` runs TypeScript project checks.
- `pnpm test` runs Vitest.
- `pnpm build` creates the static SPA build in `dist/`.

## Deployment

`wrangler.jsonc` points Cloudflare Workers Static Assets to `./dist` and enables SPA fallback routing.
