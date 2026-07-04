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
			expectedRatios: [2.89, 1.92, 1.43, 1.12, 0.92, 0.78],
			expectedPostShiftRpms: [null, 5979, 6703, 7049, 7393, 7630],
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
			expectedRatios: [2.89, 1.59, 1.2, 1, 0.87, 0.78],
			expectedPostShiftRpms: [null, 4952, 6792, 7500, 7830, 8069],
		},
	])("computes canonical ratios and post-shift RPMs", ({
		spec,
		expectedRatios,
		expectedPostShiftRpms,
	}) => {
		const plan = computeGearPlan(spec);

		expect(plan.spec).toBe(spec);
		expect(plan.spec).toEqual(spec);
		expect(plan.ratios).toEqual(expectedRatios);
		expect(
			plan.postShiftRpms.map((rpm) => (rpm === null ? null : Math.round(rpm))),
		).toEqual(expectedPostShiftRpms);
	});
});
