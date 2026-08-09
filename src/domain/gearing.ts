import { powerMeanGearRatios } from "@/domain/curve";

export const USED_GEAR_COUNT_OPTIONS = [3, 4, 5, 6, 7, 8, 9, 10];

export type CalculatorInputs = {
	launchRatio: number;
	topSpeedRatio: number;
	gearCount: number;
	highGearDensityPercent: number;
	shiftRpm: number;
};

export type CalculatorResult = {
	inputs: CalculatorInputs;
	/** Two-decimal canonical ratios, length === inputs.gearCount. */
	ratios: number[];
	/** Exact (unrounded) RPM after shifting into each gear; null for first gear. */
	postShiftRpms: (number | null)[];
};

export const DEFAULT_CALCULATOR_INPUTS: CalculatorInputs = {
	launchRatio: 2.89,
	topSpeedRatio: 0.78,
	gearCount: 6,
	highGearDensityPercent: 50,
	shiftRpm: 9000,
};

export function calculateResult(inputs: CalculatorInputs): CalculatorResult {
	const rawRatios = powerMeanGearRatios(
		inputs.highGearDensityPercent / 100,
		inputs.gearCount,
		inputs.launchRatio,
		inputs.topSpeedRatio,
	);
	const ratios = rawRatios.map((ratio) => Math.round(ratio * 100) / 100);
	const postShiftRpms = ratios.map((ratio, index) =>
		index === 0
			? null
			: inputs.shiftRpm * (ratio / (ratios[index - 1] ?? ratio)),
	);

	return { inputs, ratios, postShiftRpms };
}
