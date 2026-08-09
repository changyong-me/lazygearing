import { powerMeanGearRatios } from "@/domain/curve";

export const USED_GEAR_COUNT_OPTIONS = [3, 4, 5, 6, 7, 8, 9, 10];

export type CalculatorInputs = {
	launchRatio: number;
	topSpeedRatio: number;
	gearCount: number;
	highGearDensityPercent: number;
	shiftRpm: number;
};

export type Gear = {
	/** Two-decimal official ratio. */
	ratio: number;
	/** Official post-shift RPM, rounded to an integer; null for first gear. */
	postShiftRpm: number | null;
};

export type CalculatorResult = {
	/** One entry per used gear, length === the Used Gear Count. */
	gears: Gear[];
	/** The RPM at which every upshift happens; the graph's redline. */
	shiftRpm: number;
	/** The last gear's official ratio; normalizes the graph's speed axis. */
	topGearRatio: number;
};

export const DEFAULT_CALCULATOR_INPUTS: CalculatorInputs = {
	launchRatio: 2.89,
	topSpeedRatio: 0.78,
	gearCount: 6,
	highGearDensityPercent: 50,
	shiftRpm: 9000,
};

/** Rounds to the two-decimal official Ratio the game accepts. */
function toOfficialRatio(ratio: number): number {
	return Math.round(ratio * 100) / 100;
}

export function calculateResult(inputs: CalculatorInputs): CalculatorResult {
	const rawRatios = powerMeanGearRatios(
		inputs.highGearDensityPercent / 100,
		inputs.gearCount,
		inputs.launchRatio,
		inputs.topSpeedRatio,
	);
	const ratios = rawRatios.map(toOfficialRatio);
	const gears = ratios.map((ratio, index) => {
		const previousRatio = index > 0 ? ratios[index - 1] : undefined;

		return {
			ratio,
			postShiftRpm:
				previousRatio === undefined
					? null
					: Math.round(inputs.shiftRpm * (ratio / previousRatio)),
		};
	});

	return {
		gears,
		shiftRpm: inputs.shiftRpm,
		// The curve pins its last endpoint to the top speed ratio.
		topGearRatio: toOfficialRatio(inputs.topSpeedRatio),
	};
}
