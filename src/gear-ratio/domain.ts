export const GEAR_COUNT_OPTIONS = [3, 4, 5, 6, 7, 8, 9, 10];
export const DEFAULT_GEAR_COUNT = 6;
export const DEFAULT_UNIFORMITY_PERCENT = 50;
export const DEFAULT_SHIFT_RPM = 9000;
export const EMPTY_VALUE = "—";

const MIN_GEAR_RATIO = 0.48;
const MAX_GEAR_RATIO = 6;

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

export type GearRatioField = "first" | "last";

export type GearRatioError = {
	kind: "individual" | "relationship";
	message: string;
};

export type GearRatioInput = {
	dirty: boolean;
	error: GearRatioError | null;
	value: string;
};

export type GearRatioInputs = Record<GearRatioField, GearRatioInput>;

export type CommittedGearRatios = {
	first: number;
	last: number;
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
	first: {
		dirty: false,
		error: null,
		value: "",
	},
	last: {
		dirty: false,
		error: null,
		value: "",
	},
};

export const relationshipErrors: Record<GearRatioField, GearRatioError> = {
	first: {
		kind: "relationship",
		message: "마지막 단 기어비 이상으로 입력하세요",
	},
	last: {
		kind: "relationship",
		message: "1단 기어비 이하로 입력하세요",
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
				message: "값을 입력하세요",
			},
			valid: false,
		};
	}

	const parsed = Number(value);

	if (Number.isNaN(parsed)) {
		return {
			error: {
				kind: "individual",
				message: "숫자를 입력하세요",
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

function buildEmptyRows(gearCount: number): GearRow[] {
	return Array.from({ length: gearCount }, (_, index) => ({
		gear: `${index + 1}단`,
		ratio: EMPTY_VALUE,
		shiftAfterRpm: EMPTY_VALUE,
	}));
}

export function calculateRows({
	firstGearRatio,
	lastGearRatio,
	gearCount,
	uniformityPercent,
	shiftRpm,
}: {
	firstGearRatio: number | null;
	lastGearRatio: number | null;
	gearCount: number;
	uniformityPercent: number;
	shiftRpm: number;
}): GearCalculation {
	if (firstGearRatio === null || lastGearRatio === null) {
		return {
			roundedRatios: null,
			rows: buildEmptyRows(gearCount),
		};
	}

	const q = 0.5 + uniformityPercent * 0.005;
	const roundedRatios = Array.from({ length: gearCount }, (_, index) => {
		const p =
			q === 1
				? index / (gearCount - 1)
				: (1 - q ** index) / (1 - q ** (gearCount - 1));
		const rawRatio = firstGearRatio * (lastGearRatio / firstGearRatio) ** p;

		return roundGearRatio(rawRatio);
	});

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
