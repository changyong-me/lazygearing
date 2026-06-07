# AGENTS.md

## Project overview

LazyGearing is a gear ratio calculator. It helps compare launch and top-speed gear ratios, used gear count, high-gear density, and shift RPM, then displays calculated ratios with a graph and result table.

## Project instructions

- When making UI, styling, layout, or visual-brand changes, consult `DESIGN.md` before implementation.
- Use Cloudflare Builds through pushes to the connected Git repository; do not run `wrangler deploy` unless explicitly requested.

## Domain glossary

- `민규 전용 메모`: A non-calculating note field requested by Minkyu for setup reference values such as final drive.

## Architecture decisions

- Use the game’s two-decimal rounded gear-ratio values as the canonical basis for calculations, comparisons, graphs, and displayed results; raw or unrounded ratios are only intermediate calculation values.
