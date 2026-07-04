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

	return { valid: true, value: parsed, formatted: parsed.toFixed(2) };
}
