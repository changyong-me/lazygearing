// Power-mean interpolation between the launch and top-speed ratios.
// Maps slider density u to the power-mean exponent lam = -SCALE * u:
// u = 0 is the geometric mean (equal ratio steps), u = 0.5 the harmonic
// mean (equal speed range per gear), u = 1 twice that high-gear density.
const DENSITY_TO_EXPONENT_SCALE = 2;

/**
 * Raw (unrounded) gear ratios from g1 down to gN.
 * u: high-gear density in [0, 1]. gearCount: >= 2 (caller-guaranteed).
 */
export function powerMeanGearRatios(
	u: number,
	gearCount: number,
	g1: number,
	gN: number,
): number[] {
	const lam = -DENSITY_TO_EXPONENT_SCALE * u;

	return Array.from({ length: gearCount }, (_, index) => {
		const t = index / (gearCount - 1);

		return lam === 0
			? g1 * (gN / g1) ** t
			: ((1 - t) * g1 ** lam + t * gN ** lam) ** (1 / lam);
	});
}
