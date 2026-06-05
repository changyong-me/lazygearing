import { useCallback, useEffect, useRef, useState } from "react";
import type {
	CalculationMethod,
	CommittedGearRatios,
	GearRatioField,
	GearRatioInputs,
} from "@/gear-ratio/domain";
import {
	initialGearRatioInputs,
	relationshipErrors,
	validateGearRatio,
} from "@/gear-ratio/domain";

const initialCommittedGearRatios: CommittedGearRatios = {
	launch: null,
	topSpeed: null,
};

type ValidatedActiveGearRatios = {
	launch: {
		formatted: string;
		value: number;
	};
	topSpeed?: {
		formatted: string;
		value: number;
	};
};

function clearRelationshipErrors(inputs: GearRatioInputs): GearRatioInputs {
	return {
		launch: {
			...inputs.launch,
			error:
				inputs.launch.error?.kind === "relationship"
					? null
					: inputs.launch.error,
		},
		topSpeed: {
			...inputs.topSpeed,
			error:
				inputs.topSpeed.error?.kind === "relationship"
					? null
					: inputs.topSpeed.error,
		},
	};
}

function validateTouchedIndividualErrors(
	inputs: GearRatioInputs,
): GearRatioInputs {
	let nextInputs = inputs;

	for (const field of ["launch", "topSpeed"] as const) {
		const input = nextInputs[field];

		if (!input.dirty && input.error === null) {
			continue;
		}

		const validation = validateGearRatio(input.value.trim());

		nextInputs = {
			...nextInputs,
			[field]: {
				...input,
				error: validation.valid ? null : validation.error,
			},
		};
	}

	return nextInputs;
}

function validateForCalculationMethod(
	inputs: GearRatioInputs,
	calculationMethod: CalculationMethod,
): GearRatioInputs {
	let nextInputs = validateTouchedIndividualErrors(
		clearRelationshipErrors(inputs),
	);

	if (calculationMethod === "sequential") {
		return nextInputs;
	}

	const launchValidation = validateGearRatio(nextInputs.launch.value.trim());
	const topSpeedValidation = validateGearRatio(
		nextInputs.topSpeed.value.trim(),
	);

	if (!launchValidation.valid || !topSpeedValidation.valid) {
		return nextInputs;
	}

	if (launchValidation.value < topSpeedValidation.value) {
		nextInputs = {
			launch: {
				...nextInputs.launch,
				error: relationshipErrors.launch,
			},
			topSpeed: {
				...nextInputs.topSpeed,
				error: relationshipErrors.topSpeed,
			},
		};
	}

	return nextInputs;
}

function blocksActiveCalculation(
	inputs: GearRatioInputs,
	calculationMethod: CalculationMethod,
) {
	return (
		inputs.launch.error !== null ||
		(calculationMethod === "interpolation" && inputs.topSpeed.error !== null)
	);
}

function getValidatedActiveGearRatios(
	inputs: GearRatioInputs,
	calculationMethod: CalculationMethod,
): ValidatedActiveGearRatios | null {
	const launchValidation = validateGearRatio(inputs.launch.value.trim());

	if (!launchValidation.valid) {
		return null;
	}

	if (calculationMethod === "sequential") {
		return {
			launch: {
				formatted: launchValidation.formatted,
				value: launchValidation.value,
			},
		};
	}

	const topSpeedValidation = validateGearRatio(inputs.topSpeed.value.trim());

	if (
		!topSpeedValidation.valid ||
		launchValidation.value < topSpeedValidation.value
	) {
		return null;
	}

	return {
		launch: {
			formatted: launchValidation.formatted,
			value: launchValidation.value,
		},
		topSpeed: {
			formatted: topSpeedValidation.formatted,
			value: topSpeedValidation.value,
		},
	};
}

function formatValidatedActiveInputs(
	inputs: GearRatioInputs,
	validatedGearRatios: ValidatedActiveGearRatios,
): GearRatioInputs {
	return {
		...inputs,
		launch: {
			...inputs.launch,
			value: validatedGearRatios.launch.formatted,
		},
		topSpeed: validatedGearRatios.topSpeed
			? {
					...inputs.topSpeed,
					value: validatedGearRatios.topSpeed.formatted,
				}
			: inputs.topSpeed,
	};
}

function commitValidatedActiveGearRatios(
	currentGearRatios: CommittedGearRatios,
	validatedGearRatios: ValidatedActiveGearRatios,
): CommittedGearRatios {
	return {
		...currentGearRatios,
		launch: validatedGearRatios.launch.value,
		...(validatedGearRatios.topSpeed
			? { topSpeed: validatedGearRatios.topSpeed.value }
			: {}),
	};
}

export function useGearRatioInputs(calculationMethod: CalculationMethod) {
	const [gearRatioInputs, setGearRatioInputs] = useState<GearRatioInputs>(
		initialGearRatioInputs,
	);
	const [committedGearRatios, setCommittedGearRatios] =
		useState<CommittedGearRatios>(initialCommittedGearRatios);
	const [hasCommittedGearRatioError, setHasCommittedGearRatioError] =
		useState(false);
	const previousCalculationMethodRef = useRef(calculationMethod);

	useEffect(() => {
		if (previousCalculationMethodRef.current === calculationMethod) {
			return;
		}

		previousCalculationMethodRef.current = calculationMethod;

		let nextInputs = validateForCalculationMethod(
			gearRatioInputs,
			calculationMethod,
		);
		const hasBlockingError = blocksActiveCalculation(
			nextInputs,
			calculationMethod,
		);
		const validatedGearRatios = hasBlockingError
			? null
			: getValidatedActiveGearRatios(nextInputs, calculationMethod);

		if (validatedGearRatios !== null) {
			nextInputs = formatValidatedActiveInputs(nextInputs, validatedGearRatios);
		}

		setGearRatioInputs(nextInputs);
		setHasCommittedGearRatioError(hasBlockingError);

		if (validatedGearRatios !== null) {
			setCommittedGearRatios((currentGearRatios) =>
				commitValidatedActiveGearRatios(currentGearRatios, validatedGearRatios),
			);
		}
	}, [calculationMethod, gearRatioInputs]);

	const handleGearRatioChange = useCallback(
		(field: GearRatioField, value: string) => {
			setGearRatioInputs((currentInputs) => {
				const currentInput = currentInputs[field];
				const otherField = field === "launch" ? "topSpeed" : "launch";
				const nextInputs: GearRatioInputs = {
					...currentInputs,
					[field]: {
						...currentInput,
						dirty: true,
						value,
					},
				};

				if (currentInput.error === null) {
					return nextInputs;
				}

				const currentValidation = validateGearRatio(value.trim());

				if (!currentValidation.valid) {
					nextInputs[field] = {
						...nextInputs[field],
						error: currentValidation.error,
					};

					if (
						currentInput.error.kind === "relationship" &&
						currentInputs[otherField].error?.kind === "relationship"
					) {
						nextInputs[otherField] = {
							...nextInputs[otherField],
							error: null,
						};
					}

					return nextInputs;
				}

				nextInputs[field] = {
					...nextInputs[field],
					error: null,
				};

				return validateForCalculationMethod(nextInputs, calculationMethod);
			});
		},
		[calculationMethod],
	);

	const commitGearRatio = useCallback(
		(field: GearRatioField) => {
			const currentInput = gearRatioInputs[field];

			if (!currentInput.dirty) {
				return;
			}

			const otherField = field === "launch" ? "topSpeed" : "launch";
			const trimmedValue = currentInput.value.trim();
			const currentValidation = validateGearRatio(trimmedValue);
			let nextInputs: GearRatioInputs = {
				...gearRatioInputs,
				[field]: {
					...currentInput,
					value: trimmedValue,
				},
			};

			if (!currentValidation.valid) {
				nextInputs[field] = {
					...nextInputs[field],
					error: currentValidation.error,
				};

				if (gearRatioInputs[otherField].error?.kind === "relationship") {
					nextInputs[otherField] = {
						...gearRatioInputs[otherField],
						error: null,
					};
				}

				setGearRatioInputs(nextInputs);
				setHasCommittedGearRatioError(
					field === "launch" || calculationMethod === "interpolation",
				);
				return;
			}

			nextInputs[field] = {
				...nextInputs[field],
				error: null,
				value: currentValidation.formatted,
			};

			const otherValidation = validateGearRatio(
				gearRatioInputs[otherField].value.trim(),
			);

			if (
				!otherValidation.valid &&
				nextInputs[otherField].error?.kind === "relationship"
			) {
				nextInputs[otherField] = {
					...nextInputs[otherField],
					error: null,
				};
			}

			nextInputs = validateForCalculationMethod(nextInputs, calculationMethod);
			const hasBlockingError = blocksActiveCalculation(
				nextInputs,
				calculationMethod,
			);
			const validatedGearRatios = hasBlockingError
				? null
				: getValidatedActiveGearRatios(nextInputs, calculationMethod);

			if (validatedGearRatios !== null) {
				nextInputs = formatValidatedActiveInputs(
					nextInputs,
					validatedGearRatios,
				);
			}

			setGearRatioInputs(nextInputs);
			setHasCommittedGearRatioError(hasBlockingError);

			if (validatedGearRatios !== null) {
				setCommittedGearRatios((currentGearRatios) =>
					commitValidatedActiveGearRatios(
						currentGearRatios,
						validatedGearRatios,
					),
				);
			} else if (!hasBlockingError) {
				setCommittedGearRatios((currentGearRatios) => ({
					...currentGearRatios,
					[field]: currentValidation.value,
				}));
			}
		},
		[calculationMethod, gearRatioInputs],
	);

	return {
		commitGearRatio,
		committedGearRatios,
		gearRatioInputs,
		hasCommittedGearRatioError,
		handleGearRatioChange,
	};
}
