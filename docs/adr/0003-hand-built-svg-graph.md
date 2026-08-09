# Hand-built SVG graph instead of a charting library

The gear graph is hand-written SVG with all geometry extracted into a pure module (`src/components/gear-graph-model.ts`) that the React component (`gear-ratio-graph.tsx`) only renders. We rejected charting libraries because the graph is a fixed, specialized picture (per-gear line segments between post-shift RPM and shift RPM, a redline, a normalized speed axis) that no library draws natively, and the pure-model split makes the geometry unit-testable without a DOM.
