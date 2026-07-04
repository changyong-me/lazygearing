// Closed-form logarithmic gear-progress curve.
// Formula and constants are product spec, fixed by issue #35.
const HIGH_GEAR_DENSITY_SHAPE = 1.11;
const MAX_LOGARITHMIC_CURVE_A = 10;

/**
 * Progress values in [0, 1] for each gear index.
 * u: high-gear density in [0, 1]. gearCount: >= 2 (caller-guaranteed).
 */
export function densityProgress(u: number, gearCount: number): number[] {
	return Array.from({ length: gearCount }, (_, index) => {
		const t = index / (gearCount - 1);
		const l = u / (u + HIGH_GEAR_DENSITY_SHAPE * (1 - u));
		const a = (1 + MAX_LOGARITHMIC_CURVE_A) ** l - 1;

		return a > 0 ? Math.log1p(a * t) / Math.log1p(a) : t;
	});
}
