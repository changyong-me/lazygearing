export const USED_GEAR_COUNT_OPTIONS = [3, 4, 5, 6, 7, 8, 9, 10];
export const DEFAULT_USED_GEAR_COUNT = 6;
export const DEFAULT_HIGH_GEAR_DENSITY_PERCENT = 50;
export const DEFAULT_CALCULATION_METHOD = "interpolation";
export const DEFAULT_FIRST_SHIFT_DROP_PERCENT = 30;
export const DEFAULT_SHIFT_RPM = 9000;
export const DEFAULT_LAUNCH_GEAR_RATIO = "2.89";
export const DEFAULT_TOP_SPEED_GEAR_RATIO = "0.78";
export const EMPTY_VALUE = "—";
export const FAILURE_VALUE = "실패";

const MIN_GEAR_RATIO = 0.48;
const MAX_GEAR_RATIO = 6;
const MIN_HIGH_GEAR_DENSITY_Q = 0.7;

const numberFormatter = new Intl.NumberFormat("en-US");

export type GearRow = {
	gear: string;
	ratio: string;
	shiftAfterRpm: string;
};

export type GearCalculation = {
	rows: GearRow[];
	roundedRatios: number[] | null;
};

export type CalculationMethod = "interpolation" | "sequential";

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

export type SuccessfulGearRatioSnapshot =
	| {
			calculationMethod: "interpolation";
			launchGearRatio: number;
			topSpeedGearRatio: number;
	  }
	| {
			calculationMethod: "sequential";
			launchGearRatio: number;
			topSpeedGearRatio: null;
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

export function formatNumber(value: number) {
	return numberFormatter.format(value);
}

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

function roundGearRatio(value: number) {
	return Math.round(value * 100) / 100;
}

function calculateHighGearDensityQ(highGearDensityPercent: number) {
	return MIN_HIGH_GEAR_DENSITY_Q ** (highGearDensityPercent / 100);
}

function buildEmptyRows(usedGearCount: number): GearRow[] {
	return Array.from({ length: usedGearCount }, (_, index) => ({
		gear: `${index + 1}단`,
		ratio: EMPTY_VALUE,
		shiftAfterRpm: EMPTY_VALUE,
	}));
}

function buildFailedRows(usedGearCount: number): GearRow[] {
	return Array.from({ length: usedGearCount }, (_, index) => ({
		gear: `${index + 1}단`,
		ratio: FAILURE_VALUE,
		shiftAfterRpm: FAILURE_VALUE,
	}));
}

function buildFailedCalculation(usedGearCount: number): GearCalculation {
	return {
		roundedRatios: null,
		rows: buildFailedRows(usedGearCount),
	};
}

function isValidGearRatioValue(value: number) {
	return (
		Number.isFinite(value) && value >= MIN_GEAR_RATIO && value <= MAX_GEAR_RATIO
	);
}

function buildCalculationFromRatios(
	roundedRatios: number[],
	shiftRpm: number,
): GearCalculation {
	return {
		roundedRatios,
		rows: roundedRatios.map((ratio, index) => ({
			gear: `${index + 1}단`,
			ratio: ratio.toFixed(2),
			shiftAfterRpm:
				index === 0
					? EMPTY_VALUE
					: formatNumber(
							Math.round(shiftRpm * (ratio / roundedRatios[index - 1])),
						),
		})),
	};
}

export function calculateRows({
	calculationMethod = DEFAULT_CALCULATION_METHOD,
	firstShiftDropPercent = DEFAULT_FIRST_SHIFT_DROP_PERCENT,
	launchGearRatio,
	topSpeedGearRatio,
	usedGearCount,
	highGearDensityPercent,
	shiftRpm,
}: {
	calculationMethod?: CalculationMethod;
	firstShiftDropPercent?: number;
	launchGearRatio: number | null;
	topSpeedGearRatio: number | null;
	usedGearCount: number;
	highGearDensityPercent: number;
	shiftRpm: number;
}): GearCalculation {
	if (launchGearRatio === null) {
		return {
			roundedRatios: null,
			rows: buildEmptyRows(usedGearCount),
		};
	}

	const q = calculateHighGearDensityQ(highGearDensityPercent);

	if (calculationMethod === "sequential") {
		const dropFactor = 1 - firstShiftDropPercent / 100;
		const ratios = [launchGearRatio];

		for (let index = 1; index < usedGearCount; index += 1) {
			const previousRatio = ratios[index - 1] ?? launchGearRatio;
			const rawRatio = previousRatio * dropFactor ** (q ** (index - 1));

			ratios.push(rawRatio);
		}

		const roundedRatios = ratios.map(roundGearRatio);

		if (roundedRatios.some((ratio) => !isValidGearRatioValue(ratio))) {
			return buildFailedCalculation(usedGearCount);
		}

		return buildCalculationFromRatios(roundedRatios, shiftRpm);
	}

	if (topSpeedGearRatio === null) {
		return {
			roundedRatios: null,
			rows: buildEmptyRows(usedGearCount),
		};
	}

	const roundedRatios = Array.from({ length: usedGearCount }, (_, index) => {
		const p =
			q === 1
				? index / (usedGearCount - 1)
				: (1 - q ** index) / (1 - q ** (usedGearCount - 1));
		const rawRatio =
			launchGearRatio * (topSpeedGearRatio / launchGearRatio) ** p;

		return roundGearRatio(rawRatio);
	});

	return buildCalculationFromRatios(roundedRatios, shiftRpm);
}
