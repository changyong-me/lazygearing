import { describe, expect, it } from "vitest";

import { powerMeanGearRatios } from "./curve";

describe("powerMeanGearRatios", () => {
	it.each([
		[3, 0],
		[3, 0.5],
		[3, 1],
		[6, 0],
		[6, 0.5],
		[6, 1],
	])(
		"pins endpoints to g1 and gN for %i gears at density %f",
		(gearCount, density) => {
			const ratios = powerMeanGearRatios(density, gearCount, 2.89, 0.78);

			expect(ratios).toHaveLength(gearCount);
			expect(ratios[0]).toBeCloseTo(2.89, 10);
			expect(ratios[ratios.length - 1]).toBeCloseTo(0.78, 10);
		},
	);

	it.each([0, 0.5, 1])("is strictly decreasing at density %f", (density) => {
		const ratios = powerMeanGearRatios(density, 6, 2.89, 0.78);

		for (let index = 1; index < ratios.length; index += 1) {
			expect(ratios[index]).toBeLessThan(ratios[index - 1] ?? Number.NaN);
		}
	});

	it("is a geometric sequence when density is zero", () => {
		const ratios = powerMeanGearRatios(0, 6, 2.89, 0.78);
		const step = (0.78 / 2.89) ** (1 / 5);

		for (let index = 1; index < ratios.length; index += 1) {
			expect(ratios[index]).toBeCloseTo(
				(ratios[index - 1] ?? Number.NaN) * step,
				10,
			);
		}
	});

	it("interpolates the harmonic mean at density 0.5", () => {
		const ratios = powerMeanGearRatios(0.5, 3, 2.89, 0.78);

		expect(ratios[1]).toBeCloseTo(2 / (1 / 2.89 + 1 / 0.78), 10);
	});
});
