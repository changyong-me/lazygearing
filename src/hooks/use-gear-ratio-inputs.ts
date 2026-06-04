import { useCallback, useState } from "react";
import type {
	CommittedGearRatios,
	GearRatioField,
	GearRatioInputs,
} from "@/gear-ratio/domain";
import {
	initialGearRatioInputs,
	relationshipErrors,
	validateGearRatio,
} from "@/gear-ratio/domain";

export function useGearRatioInputs() {
	const [gearRatioInputs, setGearRatioInputs] = useState<GearRatioInputs>(
		initialGearRatioInputs,
	);
	const [committedGearRatios, setCommittedGearRatios] =
		useState<CommittedGearRatios | null>(null);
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

				if (currentInput.error.kind !== "relationship") {
					nextInputs[field] = {
						...nextInputs[field],
						error: null,
					};

					return nextInputs;
				}

				const otherValidation = validateGearRatio(
					currentInputs[otherField].value.trim(),
				);

				if (!otherValidation.valid) {
					nextInputs[field] = {
						...nextInputs[field],
						error: null,
					};

					return nextInputs;
				}

				const launchValue =
					field === "launch" ? currentValidation.value : otherValidation.value;
				const topSpeedValue =
					field === "topSpeed"
						? currentValidation.value
						: otherValidation.value;

				if (launchValue < topSpeedValue) {
					nextInputs.launch = {
						...nextInputs.launch,
						error: relationshipErrors.launch,
					};
					nextInputs.topSpeed = {
						...nextInputs.topSpeed,
						error: relationshipErrors.topSpeed,
					};

					return nextInputs;
				}

				nextInputs.launch = {
					...nextInputs.launch,
					error:
						nextInputs.launch.error?.kind === "relationship"
							? null
							: nextInputs.launch.error,
				};
				nextInputs.topSpeed = {
					...nextInputs.topSpeed,
					error:
						nextInputs.topSpeed.error?.kind === "relationship"
							? null
							: nextInputs.topSpeed.error,
				};

				return nextInputs;
			});
		},
		[],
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

			if (!otherValidation.valid) {
				if (nextInputs[otherField].error?.kind === "relationship") {
					nextInputs[otherField] = {
						...nextInputs[otherField],
						error: null,
					};
				}

				setGearRatioInputs(nextInputs);
				return;
			}

			const launchValue =
				field === "launch" ? currentValidation.value : otherValidation.value;
			const topSpeedValue =
				field === "topSpeed" ? currentValidation.value : otherValidation.value;

			if (launchValue < topSpeedValue) {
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

				setGearRatioInputs(nextInputs);
				setHasCommittedGearRatioError(true);
				return;
			}

			nextInputs = {
				launch: {
					...nextInputs.launch,
					error: null,
				},
				topSpeed: {
					...nextInputs.topSpeed,
					error: null,
				},
			};

			setGearRatioInputs(nextInputs);
			setHasCommittedGearRatioError(false);
			setCommittedGearRatios({
				launch: launchValue,
				topSpeed: topSpeedValue,
			});
		},
		[gearRatioInputs],
	);

	return {
		commitGearRatio,
		committedGearRatios,
		gearRatioInputs,
		hasCommittedGearRatioError,
		handleGearRatioChange,
	};
}
