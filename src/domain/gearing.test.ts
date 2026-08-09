import { describe, expect, it } from "vitest";

import {
	type CalculatorInputs,
	calculateResult,
	DEFAULT_CALCULATOR_INPUTS,
} from "./gearing";

describe("calculateResult", () => {
	it.each<{
		expectedPostShiftRpms: (number | null)[];
		expectedRatios: number[];
		inputs: CalculatorInputs;
	}>([
		{
			inputs: DEFAULT_CALCULATOR_INPUTS,
			expectedRatios: [2.89, 1.88, 1.39, 1.1, 0.91, 0.78],
			expectedPostShiftRpms: [null, 5855, 6654, 7122, 7445, 7714],
		},
		{
			inputs: {
				...DEFAULT_CALCULATOR_INPUTS,
				highGearDensityPercent: 0,
			},
			expectedRatios: [2.89, 2.22, 1.71, 1.32, 1.01, 0.78],
			expectedPostShiftRpms: [null, 6913, 6932, 6947, 6886, 6950],
		},
		{
			inputs: {
				...DEFAULT_CALCULATOR_INPUTS,
				highGearDensityPercent: 100,
			},
			expectedRatios: [2.89, 1.53, 1.17, 0.98, 0.86, 0.78],
			expectedPostShiftRpms: [null, 4765, 6882, 7538, 7898, 8163],
		},
	])(
		"computes canonical ratios and post-shift RPMs",
		({ inputs, expectedRatios, expectedPostShiftRpms }) => {
			const result = calculateResult(inputs);

			expect(result.inputs).toBe(inputs);
			expect(result.inputs).toEqual(inputs);
			expect(result.ratios).toEqual(expectedRatios);
			expect(
				result.postShiftRpms.map((rpm) =>
					rpm === null ? null : Math.round(rpm),
				),
			).toEqual(expectedPostShiftRpms);
		},
	);
});
