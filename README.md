# LazyGearing

Forza Horizon gear ratio calculator for quickly generating gearbox ratios and shift RPMs.

## Scripts

- `pnpm dev` starts the Vite development server.
- `pnpm lint` runs Biome checks.
- `pnpm format` formats files with Biome.
- `pnpm typecheck` runs TypeScript project checks.
- `pnpm test` runs Vitest.
- `pnpm build` creates the static SPA build in `dist/`.
- `pnpm preview` serves the production build locally with Vite.
- `pnpm deploy` deploys the current `dist/` assets with Wrangler.

## Deployment

`wrangler.jsonc` points Cloudflare Workers Static Assets to `./dist` and enables SPA fallback routing.

For Cloudflare Builds:

- Build command: `pnpm build`
- Deploy command: `pnpm run deploy`
