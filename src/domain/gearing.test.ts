import { describe, expect, it } from "vitest";

import {
	computeGearPlan,
	DEFAULT_GEAR_PLAN_SPEC,
	type GearPlanSpec,
} from "./gearing";

describe("computeGearPlan", () => {
	it.each<{
		expectedPostShiftRpms: (number | null)[];
		expectedRatios: number[];
		spec: GearPlanSpec;
	}>([
		{
			spec: DEFAULT_GEAR_PLAN_SPEC,
			expectedRatios: [2.89, 1.88, 1.39, 1.1, 0.91, 0.78],
			expectedPostShiftRpms: [null, 5855, 6654, 7122, 7445, 7714],
		},
		{
			spec: {
				...DEFAULT_GEAR_PLAN_SPEC,
				highGearDensityPercent: 0,
			},
			expectedRatios: [2.89, 2.22, 1.71, 1.32, 1.01, 0.78],
			expectedPostShiftRpms: [null, 6913, 6932, 6947, 6886, 6950],
		},
		{
			spec: {
				...DEFAULT_GEAR_PLAN_SPEC,
				highGearDensityPercent: 100,
			},
			expectedRatios: [2.89, 1.53, 1.17, 0.98, 0.86, 0.78],
			expectedPostShiftRpms: [null, 4765, 6882, 7538, 7898, 8163],
		},
	])(
		"computes canonical ratios and post-shift RPMs",
		({ spec, expectedRatios, expectedPostShiftRpms }) => {
			const plan = computeGearPlan(spec);

			expect(plan.spec).toBe(spec);
			expect(plan.spec).toEqual(spec);
			expect(plan.ratios).toEqual(expectedRatios);
			expect(
				plan.postShiftRpms.map((rpm) =>
					rpm === null ? null : Math.round(rpm),
				),
			).toEqual(expectedPostShiftRpms);
		},
	);
});
