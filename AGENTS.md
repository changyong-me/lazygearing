# AGENTS.md

## Project Overview

LazyGearing is a gear ratio calculator. It helps compare launch and top-speed gear ratios, used gear count, high-gear density, and shift RPM, then displays calculated ratios with a graph and result table.

## Domain Assumptions

- The game uses the two-decimal rounded gear ratios shown by the app.
- Raw or unrounded ratios are intermediate calculation values, not in-game gear ratios.
- LazyGearing's displayed results are based on the same rounded gear-ratio values used in the game.

## Design Guidance

- When making UI, styling, layout, or visual-brand changes, consult `DESIGN.md` before implementation.
- Treat `DESIGN.md` as the project's visual direction and design-token reference.

## Deployment

This project uses Cloudflare Builds for deployment. Deployments are triggered by pushing changes to the connected Git repository. Do not deploy this project directly with `wrangler deploy` unless the user explicitly asks for a direct Wrangler deployment.
