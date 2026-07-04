import { densityProgress } from "@/domain/curve";

export const USED_GEAR_COUNT_OPTIONS = [3, 4, 5, 6, 7, 8, 9, 10];

export type GearPlanSpec = {
	launchRatio: number;
	topSpeedRatio: number;
	gearCount: number;
	highGearDensityPercent: number;
	shiftRpm: number;
};

export type GearPlan = {
	spec: GearPlanSpec;
	/** Two-decimal canonical ratios, length === spec.gearCount. */
	ratios: number[];
	/** Exact (unrounded) RPM after shifting into each gear; null for first gear. */
	postShiftRpms: (number | null)[];
};

export const DEFAULT_GEAR_PLAN_SPEC: GearPlanSpec = {
	launchRatio: 2.89,
	topSpeedRatio: 0.78,
	gearCount: 6,
	highGearDensityPercent: 50,
	shiftRpm: 9000,
};

export function computeGearPlan(spec: GearPlanSpec): GearPlan {
	const progress = densityProgress(
		spec.highGearDensityPercent / 100,
		spec.gearCount,
	);
	const ratios = progress.map(
		(p) =>
			Math.round(
				spec.launchRatio * (spec.topSpeedRatio / spec.launchRatio) ** p * 100,
			) / 100,
	);
	const postShiftRpms = ratios.map((ratio, index) =>
		index === 0 ? null : spec.shiftRpm * (ratio / (ratios[index - 1] ?? ratio)),
	);

	return { spec, ratios, postShiftRpms };
}
