import { useCallback, useLayoutEffect, useRef, useState } from "react";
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
	const [pendingSelectionField, setPendingSelectionField] =
		useState<GearRatioField | null>(null);
	const firstGearRatioRef = useRef<HTMLInputElement>(null);
	const lastGearRatioRef = useRef<HTMLInputElement>(null);

	useLayoutEffect(() => {
		if (pendingSelectionField === null) {
			return;
		}

		const input =
			pendingSelectionField === "first"
				? firstGearRatioRef.current
				: lastGearRatioRef.current;

		input?.select();
		setPendingSelectionField(null);
	}, [pendingSelectionField]);

	const handleGearRatioChange = useCallback(
		(field: GearRatioField, value: string) => {
			setGearRatioInputs((currentInputs) => {
				const currentInput = currentInputs[field];
				const otherField = field === "first" ? "last" : "first";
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

				const firstValue =
					field === "first" ? currentValidation.value : otherValidation.value;
				const lastValue =
					field === "last" ? currentValidation.value : otherValidation.value;

				if (firstValue < lastValue) {
					nextInputs.first = {
						...nextInputs.first,
						error: relationshipErrors.first,
					};
					nextInputs.last = {
						...nextInputs.last,
						error: relationshipErrors.last,
					};

					return nextInputs;
				}

				nextInputs.first = {
					...nextInputs.first,
					error:
						nextInputs.first.error?.kind === "relationship"
							? null
							: nextInputs.first.error,
				};
				nextInputs.last = {
					...nextInputs.last,
					error:
						nextInputs.last.error?.kind === "relationship"
							? null
							: nextInputs.last.error,
				};

				return nextInputs;
			});
		},
		[],
	);

	const commitGearRatio = useCallback(
		(field: GearRatioField, source: "blur" | "enter") => {
			const currentInput = gearRatioInputs[field];

			if (!currentInput.dirty) {
				return;
			}

			const otherField = field === "first" ? "last" : "first";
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
				return;
			}

			nextInputs[field] = {
				...nextInputs[field],
				error: null,
				value: currentValidation.formatted,
			};

			if (source === "enter") {
				setPendingSelectionField(field);
			}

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

			const firstValue =
				field === "first" ? currentValidation.value : otherValidation.value;
			const lastValue =
				field === "last" ? currentValidation.value : otherValidation.value;

			if (firstValue < lastValue) {
				nextInputs = {
					first: {
						...nextInputs.first,
						error: relationshipErrors.first,
					},
					last: {
						...nextInputs.last,
						error: relationshipErrors.last,
					},
				};

				setGearRatioInputs(nextInputs);
				return;
			}

			nextInputs = {
				first: {
					...nextInputs.first,
					error: null,
				},
				last: {
					...nextInputs.last,
					error: null,
				},
			};

			setGearRatioInputs(nextInputs);
			setCommittedGearRatios({
				first: firstValue,
				last: lastValue,
			});
		},
		[gearRatioInputs],
	);

	return {
		commitGearRatio,
		committedGearRatios,
		firstGearRatioRef,
		gearRatioInputs,
		handleGearRatioChange,
		lastGearRatioRef,
	};
}
