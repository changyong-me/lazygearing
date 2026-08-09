import { DEFAULT_CALCULATOR_INPUTS } from "@/domain/gearing";
import { formatRatio } from "@/lib/format";

export const MIN_GEAR_RATIO = 0.48;
export const MAX_GEAR_RATIO = 6;

export type IndividualRatioErrorCode =
	| "invalid-number"
	| "too-many-decimals"
	| "out-of-range";
export type RelationshipRatioErrorCode = "below-top-speed" | "above-launch";
export type RatioErrorCode =
	| IndividualRatioErrorCode
	| RelationshipRatioErrorCode;

export type RatioTextValidation =
	| { valid: true; value: number; formatted: string }
	| { valid: false; code: IndividualRatioErrorCode };

export function validateRatioText(text: string): RatioTextValidation {
	const trimmed = text.trim();

	if (trimmed === "") {
		return { valid: false, code: "invalid-number" };
	}

	const parsed = Number(trimmed);

	if (Number.isNaN(parsed)) {
		return { valid: false, code: "invalid-number" };
	}

	if ((trimmed.split(".")[1]?.length ?? 0) > 2) {
		return { valid: false, code: "too-many-decimals" };
	}

	if (parsed < MIN_GEAR_RATIO || parsed > MAX_GEAR_RATIO) {
		return { valid: false, code: "out-of-range" };
	}

	return { valid: true, value: parsed, formatted: formatRatio(parsed) };
}

export type RatioRelationshipError = {
	launch: "below-top-speed";
	topSpeed: "above-launch";
};

/** The Launch Ratio must be greater than or equal to the Top Speed Ratio. */
export function validateRatioRelationship(
	launchRatio: number,
	topSpeedRatio: number,
): RatioRelationshipError | null {
	if (launchRatio < topSpeedRatio) {
		return { launch: "below-top-speed", topSpeed: "above-launch" };
	}

	return null;
}

export const USED_GEAR_COUNT_OPTIONS = [3, 4, 5, 6, 7, 8, 9, 10];

export type OptionBounds = {
	min: number;
	max: number;
	step: number;
};

export const HIGH_GEAR_DENSITY_BOUNDS: OptionBounds = {
	min: 0,
	max: 100,
	step: 1,
};

export const SHIFT_RPM_BOUNDS: OptionBounds = {
	min: 2000,
	max: 16000,
	step: 100,
};

function clampToBounds(value: number, bounds: OptionBounds, fallback: number) {
	if (Number.isNaN(value)) {
		return fallback;
	}

	return Math.min(bounds.max, Math.max(bounds.min, value));
}

export function clampGearCount(gearCount: number): number {
	if (Number.isNaN(gearCount)) {
		return DEFAULT_CALCULATOR_INPUTS.gearCount;
	}

	return USED_GEAR_COUNT_OPTIONS.reduce((nearest, option) =>
		Math.abs(option - gearCount) < Math.abs(nearest - gearCount)
			? option
			: nearest,
	);
}

export function clampHighGearDensityPercent(percent: number): number {
	return clampToBounds(
		percent,
		HIGH_GEAR_DENSITY_BOUNDS,
		DEFAULT_CALCULATOR_INPUTS.highGearDensityPercent,
	);
}

export function clampShiftRpm(shiftRpm: number): number {
	return clampToBounds(
		shiftRpm,
		SHIFT_RPM_BOUNDS,
		DEFAULT_CALCULATOR_INPUTS.shiftRpm,
	);
}
