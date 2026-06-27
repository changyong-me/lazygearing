import { describe, expect, it } from "vitest";

import { calculateRows } from "./domain";

const defaultCalculationInput = {
	launchGearRatio: 2.89,
	shiftRpm: 9000,
	topSpeedGearRatio: 0.78,
	usedGearCount: 6,
};

function calculateRoundedRatios(highGearDensityPercent: number) {
	return calculateRows({
		...defaultCalculationInput,
		highGearDensityPercent,
	}).roundedRatios;
}

describe("calculateRows", () => {
	it("maps 0% high gear density to geometric ratios", () => {
		expect(calculateRoundedRatios(0)).toEqual([
			2.89, 2.22, 1.71, 1.32, 1.01, 0.78,
		]);
	});

	it("maps 50% high gear density to natural rational ratios", () => {
		expect(calculateRoundedRatios(50)).toEqual([
			2.89, 1.88, 1.39, 1.1, 0.91, 0.78,
		]);
	});

	it("maps 100% high gear density to the opposite geometric RMS curvature", () => {
		expect(calculateRoundedRatios(100)).toEqual([
			2.89, 1.56, 1.15, 0.96, 0.85, 0.78,
		]);
	});
});
