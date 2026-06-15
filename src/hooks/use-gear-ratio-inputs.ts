import { useCallback, useState } from "react";
import type {
	GearRatioField,
	GearRatioInputs,
	SuccessfulGearRatioSnapshot,
} from "@/gear-ratio/domain";
import {
	initialGearRatioInputs,
	relationshipErrors,
	validateGearRatio,
} from "@/gear-ratio/domain";

type ValidatedActiveGearRatios = {
	launch: {
		formatted: string;
		value: number;
	};
	topSpeed: {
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

function validateIndividualErrors(inputs: GearRatioInputs): GearRatioInputs {
	let nextInputs = inputs;

	for (const field of ["launch", "topSpeed"] as const) {
		const input = nextInputs[field];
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

function validateGearRatioInputs(inputs: GearRatioInputs): GearRatioInputs {
	let nextInputs = validateIndividualErrors(clearRelationshipErrors(inputs));

	const launchValidation = validateGearRatio(nextInputs.launch.value.trim());
	const topSpeedValidation = validateGearRatio(
		nextInputs.topSpeed.value.trim(),
	);

	if (!launchValidation.valid || !topSpeedValidation.valid) {
		return nextInputs;
	}

	// Gear-ratio comparisons use the game's two-decimal canonical values.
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

function blocksActiveCalculation(inputs: GearRatioInputs) {
	return inputs.launch.error !== null || inputs.topSpeed.error !== null;
}

function getValidatedActiveGearRatios(
	inputs: GearRatioInputs,
): ValidatedActiveGearRatios | null {
	const launchValidation = validateGearRatio(inputs.launch.value.trim());

	if (!launchValidation.valid) {
		return null;
	}

	const topSpeedValidation = validateGearRatio(inputs.topSpeed.value.trim());

	if (!topSpeedValidation.valid) {
		return null;
	}

	// Active snapshots only accept the game's two-decimal canonical values.
	if (launchValidation.value < topSpeedValidation.value) {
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
		topSpeed: {
			...inputs.topSpeed,
			value: validatedGearRatios.topSpeed.formatted,
		},
	};
}

function buildSuccessfulGearRatioSnapshot(
	validatedGearRatios: ValidatedActiveGearRatios,
): SuccessfulGearRatioSnapshot {
	return {
		launchGearRatio: validatedGearRatios.launch.value,
		topSpeedGearRatio: validatedGearRatios.topSpeed.value,
	};
}

export function useGearRatioInputs() {
	const [gearRatioInputs, setGearRatioInputs] = useState<GearRatioInputs>(
		initialGearRatioInputs,
	);
	const [successfulGearRatioSnapshot, setSuccessfulGearRatioSnapshot] =
		useState<SuccessfulGearRatioSnapshot | null>(() => {
			const validatedGearRatios = getValidatedActiveGearRatios(
				initialGearRatioInputs,
			);

			return validatedGearRatios === null
				? null
				: buildSuccessfulGearRatioSnapshot(validatedGearRatios);
		});
	const [hasCommittedGearRatioError, setHasCommittedGearRatioError] =
		useState(false);

	const handleGearRatioChange = useCallback(
		(field: GearRatioField, value: string) => {
			setGearRatioInputs((currentInputs) => {
				const currentInput = currentInputs[field];
				const otherField = field === "launch" ? "topSpeed" : "launch";
				const nextInputs: GearRatioInputs = {
					...currentInputs,
					[field]: {
						...currentInput,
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

				return validateGearRatioInputs(nextInputs);
			});
		},
		[],
	);

	const commitGearRatio = useCallback(
		(field: GearRatioField) => {
			const currentInput = gearRatioInputs[field];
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
				setHasCommittedGearRatioError(true);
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

			nextInputs = validateGearRatioInputs(nextInputs);
			const hasBlockingError = blocksActiveCalculation(nextInputs);
			const validatedGearRatios = hasBlockingError
				? null
				: getValidatedActiveGearRatios(nextInputs);

			if (validatedGearRatios !== null) {
				nextInputs = formatValidatedActiveInputs(
					nextInputs,
					validatedGearRatios,
				);
			}

			setGearRatioInputs(nextInputs);
			setHasCommittedGearRatioError(hasBlockingError);

			if (validatedGearRatios !== null) {
				setSuccessfulGearRatioSnapshot(
					buildSuccessfulGearRatioSnapshot(validatedGearRatios),
				);
			}
		},
		[gearRatioInputs],
	);

	return {
		commitGearRatio,
		gearRatioInputs,
		hasCommittedGearRatioError,
		handleGearRatioChange,
		successfulGearRatioSnapshot,
	};
}
