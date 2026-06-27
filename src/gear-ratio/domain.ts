export const USED_GEAR_COUNT_OPTIONS = [3, 4, 5, 6, 7, 8, 9, 10];
export const DEFAULT_USED_GEAR_COUNT = 6;
export const DEFAULT_HIGH_GEAR_DENSITY_PERCENT = 50;
export const DEFAULT_SHIFT_RPM = 9000;
export const DEFAULT_LAUNCH_GEAR_RATIO = "2.89";
export const DEFAULT_TOP_SPEED_GEAR_RATIO = "0.78";
export const EMPTY_VALUE = "—";

const MIN_GEAR_RATIO = 0.48;
const MAX_GEAR_RATIO = 6;
const ALPHA_LINEAR_EPSILON = 1e-10;
const CURVATURE_BISECTION_ITERATIONS = 80;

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

function isAlphaNearLinear(alpha: number) {
	return Math.abs(alpha - 1) < ALPHA_LINEAR_EPSILON;
}

function calculatePhi({
	alpha,
	gearIndex,
	usedGearCount,
}: {
	alpha: number;
	gearIndex: number;
	usedGearCount: number;
}) {
	const finalGearIndex = usedGearCount - 1;

	if (isAlphaNearLinear(alpha)) {
		return gearIndex / finalGearIndex;
	}

	return (alpha ** gearIndex - 1) / (alpha ** finalGearIndex - 1);
}

function calculateSignedRmsCurvature(alpha: number, usedGearCount: number) {
	if (isAlphaNearLinear(alpha)) {
		return 0;
	}

	let squaredCurvatureSum = 0;
	let signedCurvatureSum = 0;

	for (let gearIndex = 1; gearIndex < usedGearCount - 1; gearIndex++) {
		const curvature =
			calculatePhi({
				alpha,
				gearIndex: gearIndex + 1,
				usedGearCount,
			}) -
			2 *
				calculatePhi({
					alpha,
					gearIndex,
					usedGearCount,
				}) +
			calculatePhi({
				alpha,
				gearIndex: gearIndex - 1,
				usedGearCount,
			});

		squaredCurvatureSum += curvature ** 2;
		signedCurvatureSum += curvature;
	}

	const rmsCurvature = Math.sqrt(squaredCurvatureSum / (usedGearCount - 1));

	return -Math.sign(signedCurvatureSum) * rmsCurvature;
}

function solveAlphaForCurvature({
	lowerAlpha,
	targetCurvature,
	upperAlpha,
	usedGearCount,
}: {
	lowerAlpha: number;
	targetCurvature: number;
	upperAlpha: number;
	usedGearCount: number;
}) {
	let lower = lowerAlpha;
	let upper = upperAlpha;

	for (
		let iteration = 0;
		iteration < CURVATURE_BISECTION_ITERATIONS;
		iteration++
	) {
		const midpoint = (lower + upper) / 2;
		const midpointCurvature = calculateSignedRmsCurvature(
			midpoint,
			usedGearCount,
		);

		if (midpointCurvature > targetCurvature) {
			lower = midpoint;
		} else {
			upper = midpoint;
		}
	}

	return (lower + upper) / 2;
}

function calculateHighGearDensityAlpha({
	highGearDensityPercent,
	rho,
	usedGearCount,
}: {
	highGearDensityPercent: number;
	rho: number;
	usedGearCount: number;
}) {
	const alphaGeo = rho ** (1 / (usedGearCount - 1));
	const geometricCurvature = Math.abs(
		calculateSignedRmsCurvature(alphaGeo, usedGearCount),
	);
	const targetCurvature =
		(2 * (highGearDensityPercent / 100) - 1) * geometricCurvature;

	if (targetCurvature === 0) {
		return 1;
	}

	const [lowerAlpha, upperAlpha] =
		targetCurvature < 0 ? [1, alphaGeo] : [1 / alphaGeo, 1];

	return solveAlphaForCurvature({
		lowerAlpha,
		targetCurvature,
		upperAlpha,
		usedGearCount,
	});
}

function buildEmptyRows(usedGearCount: number): GearRow[] {
	return Array.from({ length: usedGearCount }, (_, index) => ({
		gear: `${index + 1}단`,
		ratio: EMPTY_VALUE,
		shiftAfterRpm: EMPTY_VALUE,
	}));
}

function buildCalculationFromRatios(
	roundedRatios: number[],
	shiftRpm: number,
): GearCalculation {
	return {
		roundedRatios,
		// Display rows and shift RPM derive from canonical two-decimal ratios.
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
	launchGearRatio,
	topSpeedGearRatio,
	usedGearCount,
	highGearDensityPercent,
	shiftRpm,
}: {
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

	if (topSpeedGearRatio === null) {
		return {
			roundedRatios: null,
			rows: buildEmptyRows(usedGearCount),
		};
	}

	const rho = launchGearRatio / topSpeedGearRatio;
	const alpha = calculateHighGearDensityAlpha({
		highGearDensityPercent,
		rho,
		usedGearCount,
	});

	// Raw interpolated ratios stop here; calculations use two-decimal game values.
	const roundedRatios = Array.from({ length: usedGearCount }, (_, index) => {
		const phi = calculatePhi({
			alpha,
			gearIndex: index,
			usedGearCount,
		});
		const rawRatio = launchGearRatio / (1 + (rho - 1) * phi);

		return roundGearRatio(rawRatio);
	});

	return buildCalculationFromRatios(roundedRatios, shiftRpm);
}
