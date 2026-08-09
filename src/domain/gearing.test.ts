import { describe, expect, it } from "vitest";

import {
	type CalculatorInputs,
	calculateResult,
	DEFAULT_CALCULATOR_INPUTS,
} from "./gearing";

describe("calculateResult", () => {
	it.each<{
		expectedGears: { ratio: number; postShiftRpm: number | null }[];
		inputs: CalculatorInputs;
	}>([
		{
			inputs: DEFAULT_CALCULATOR_INPUTS,
			expectedGears: [
				{ ratio: 2.89, postShiftRpm: null },
				{ ratio: 1.88, postShiftRpm: 5855 },
				{ ratio: 1.39, postShiftRpm: 6654 },
				{ ratio: 1.1, postShiftRpm: 7122 },
				{ ratio: 0.91, postShiftRpm: 7445 },
				{ ratio: 0.78, postShiftRpm: 7714 },
			],
		},
		{
			inputs: {
				...DEFAULT_CALCULATOR_INPUTS,
				highGearDensityPercent: 0,
			},
			expectedGears: [
				{ ratio: 2.89, postShiftRpm: null },
				{ ratio: 2.22, postShiftRpm: 6913 },
				{ ratio: 1.71, postShiftRpm: 6932 },
				{ ratio: 1.32, postShiftRpm: 6947 },
				{ ratio: 1.01, postShiftRpm: 6886 },
				{ ratio: 0.78, postShiftRpm: 6950 },
			],
		},
		{
			inputs: {
				...DEFAULT_CALCULATOR_INPUTS,
				highGearDensityPercent: 100,
			},
			expectedGears: [
				{ ratio: 2.89, postShiftRpm: null },
				{ ratio: 1.53, postShiftRpm: 4765 },
				{ ratio: 1.17, postShiftRpm: 6882 },
				{ ratio: 0.98, postShiftRpm: 7538 },
				{ ratio: 0.86, postShiftRpm: 7898 },
				{ ratio: 0.78, postShiftRpm: 8163 },
			],
		},
	])(
		"computes official gears and derived values",
		({ inputs, expectedGears }) => {
			const result = calculateResult(inputs);

			expect(result.gears).toEqual(expectedGears);
			expect(result.shiftRpm).toBe(inputs.shiftRpm);
			expect(result.topGearRatio).toBe(inputs.topSpeedRatio);
		},
	);
});
