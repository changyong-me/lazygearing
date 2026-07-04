export const DEFAULT_LAUNCH_GEAR_RATIO = "2.89";
export const DEFAULT_TOP_SPEED_GEAR_RATIO = "0.78";

const MIN_GEAR_RATIO = 0.48;
const MAX_GEAR_RATIO = 6;

export type GearRatioField = "launch" | "topSpeed";

export type GearRatioError = {
	kind: "individual" | "relationship";
	message: string;
};

export type GearRatioInput = {
	error: GearRatioError | null;
	value: string;
};

export type GearRatioInputs = Record<GearRatioField, GearRatioInput>;

export type SuccessfulGearRatioSnapshot = {
	launchGearRatio: number;
	topSpeedGearRatio: number;
};

type ValidGearRatio = {
	formatted: string;
	value: number;
};

type GearRatioValidation =
	| {
			error: GearRatioError;
			valid: false;
	  }
	| ({
			valid: true;
	  } & ValidGearRatio);

export const initialGearRatioInputs: GearRatioInputs = {
	launch: {
		error: null,
		value: DEFAULT_LAUNCH_GEAR_RATIO,
	},
	topSpeed: {
		error: null,
		value: DEFAULT_TOP_SPEED_GEAR_RATIO,
	},
};

export const relationshipErrors: Record<GearRatioField, GearRatioError> = {
	launch: {
		kind: "relationship",
		message: "탑 스피드 기어비 이상을 입력하세요",
	},
	topSpeed: {
		kind: "relationship",
		message: "런치 기어비 이하를 입력하세요",
	},
};

function hasMoreThanTwoDecimals(value: string) {
	const decimalPart = value.split(".")[1];

	return decimalPart !== undefined && decimalPart.length > 2;
}

export function validateGearRatio(value: string): GearRatioValidation {
	if (value === "") {
		return {
			error: {
				kind: "individual",
				message: "올바른 숫자를 입력하세요",
			},
			valid: false,
		};
	}

	const parsed = Number(value);

	if (Number.isNaN(parsed)) {
		return {
			error: {
				kind: "individual",
				message: "올바른 숫자를 입력하세요",
			},
			valid: false,
		};
	}

	if (hasMoreThanTwoDecimals(value)) {
		return {
			error: {
				kind: "individual",
				message: "소수점 둘째 자리까지 입력하세요",
			},
			valid: false,
		};
	}

	if (parsed < MIN_GEAR_RATIO || parsed > MAX_GEAR_RATIO) {
		return {
			error: {
				kind: "individual",
				message: "0.48부터 6.00까지 입력하세요",
			},
			valid: false,
		};
	}

	return {
		formatted: parsed.toFixed(2),
		valid: true,
		value: parsed,
	};
}
