import {
	type CalculatorInputs,
	DEFAULT_CALCULATOR_INPUTS,
} from "@/domain/gearing";
import {
	clampGearCount,
	clampHighGearDensityPercent,
	clampShiftRpm,
	type RatioErrorCode,
	type RatioTextValidation,
	validateRatioRelationship,
	validateRatioText,
} from "@/domain/inputs";
import { formatRatio } from "@/lib/format";

export type RatioFieldId = "launch" | "topSpeed";

export type RatioFieldState = {
	text: string;
	error: RatioErrorCode | null;
};

export type CalculatorState = {
	fields: Record<RatioFieldId, RatioFieldState>;
	gearCount: number;
	highGearDensityPercent: number;
	shiftRpm: number;
	/** #22's single successful snapshot. Always present and always renderable. */
	committed: CalculatorInputs;
	/** True after a commit with any blocking error; cleared by a fully valid commit. */
	frozen: boolean;
};

export type CalculatorEvent =
	| { type: "ratio-edited"; field: RatioFieldId; text: string }
	| { type: "ratio-committed"; field: RatioFieldId }
	| { type: "gear-count-changed"; gearCount: number }
	| { type: "density-changed"; highGearDensityPercent: number }
	| { type: "shift-rpm-changed"; shiftRpm: number };

type ValidRatio = { value: number; formatted: string };

type NormalizedRatios = {
	fields: Record<RatioFieldId, RatioFieldState>;
	/** Non-null iff both fields are individually valid AND launch >= topSpeed. */
	ratios: Record<RatioFieldId, ValidRatio> | null;
};

const OTHER_FIELD = { launch: "topSpeed", topSpeed: "launch" } as const;

const RELATIONSHIP_ERROR_CODES = new Set<RatioErrorCode>([
	"below-top-speed",
	"above-launch",
]);

export const initialCalculatorState: CalculatorState = {
	fields: {
		launch: {
			text: formatRatio(DEFAULT_CALCULATOR_INPUTS.launchRatio),
			error: null,
		},
		topSpeed: {
			text: formatRatio(DEFAULT_CALCULATOR_INPUTS.topSpeedRatio),
			error: null,
		},
	},
	gearCount: DEFAULT_CALCULATOR_INPUTS.gearCount,
	highGearDensityPercent: DEFAULT_CALCULATOR_INPUTS.highGearDensityPercent,
	shiftRpm: DEFAULT_CALCULATOR_INPUTS.shiftRpm,
	committed: DEFAULT_CALCULATOR_INPUTS,
	frozen: false,
};

function isRelationshipError(error: RatioErrorCode | null) {
	return error !== null && RELATIONSHIP_ERROR_CODES.has(error);
}

function toValidRatio(validation: RatioTextValidation): ValidRatio | null {
	return validation.valid
		? { value: validation.value, formatted: validation.formatted }
		: null;
}

function normalizeRatioFields(
	fields: Record<RatioFieldId, RatioFieldState>,
	knownValidations: Partial<Record<RatioFieldId, RatioTextValidation>> = {},
): NormalizedRatios {
	const launchValidation =
		knownValidations.launch ?? validateRatioText(fields.launch.text);
	const topSpeedValidation =
		knownValidations.topSpeed ?? validateRatioText(fields.topSpeed.text);
	const launchRatio = toValidRatio(launchValidation);
	const topSpeedRatio = toValidRatio(topSpeedValidation);
	const nextFields: Record<RatioFieldId, RatioFieldState> = {
		launch: {
			text: fields.launch.text,
			error: launchValidation.valid ? null : launchValidation.code,
		},
		topSpeed: {
			text: fields.topSpeed.text,
			error: topSpeedValidation.valid ? null : topSpeedValidation.code,
		},
	};

	if (launchRatio === null || topSpeedRatio === null) {
		return { fields: nextFields, ratios: null };
	}

	const relationshipError = validateRatioRelationship(
		launchRatio.value,
		topSpeedRatio.value,
	);

	if (relationshipError !== null) {
		return {
			fields: {
				launch: { ...nextFields.launch, error: relationshipError.launch },
				topSpeed: { ...nextFields.topSpeed, error: relationshipError.topSpeed },
			},
			ratios: null,
		};
	}

	return {
		fields: nextFields,
		ratios: { launch: launchRatio, topSpeed: topSpeedRatio },
	};
}

function clearOtherRelationshipError(
	fields: Record<RatioFieldId, RatioFieldState>,
	field: RatioFieldId,
) {
	const otherField = OTHER_FIELD[field];

	if (!isRelationshipError(fields[otherField].error)) {
		return fields;
	}

	return {
		...fields,
		[otherField]: { ...fields[otherField], error: null },
	};
}

function updateCommittedOption(
	state: CalculatorState,
	value: Partial<
		Pick<CalculatorInputs, "gearCount" | "highGearDensityPercent" | "shiftRpm">
	>,
) {
	return state.frozen ? state.committed : { ...state.committed, ...value };
}

export function calculatorReducer(
	state: CalculatorState,
	event: CalculatorEvent,
): CalculatorState {
	switch (event.type) {
		case "gear-count-changed": {
			const gearCount = clampGearCount(event.gearCount);

			return {
				...state,
				gearCount,
				committed: updateCommittedOption(state, { gearCount }),
			};
		}
		case "density-changed": {
			const highGearDensityPercent = clampHighGearDensityPercent(
				event.highGearDensityPercent,
			);

			return {
				...state,
				highGearDensityPercent,
				committed: updateCommittedOption(state, { highGearDensityPercent }),
			};
		}
		case "shift-rpm-changed": {
			const shiftRpm = clampShiftRpm(event.shiftRpm);

			return {
				...state,
				shiftRpm,
				committed: updateCommittedOption(state, { shiftRpm }),
			};
		}
		case "ratio-edited": {
			const fields = {
				...state.fields,
				[event.field]: { ...state.fields[event.field], text: event.text },
			};

			if (state.fields[event.field].error === null) {
				return { ...state, fields };
			}

			const validation = validateRatioText(event.text);

			if (!validation.valid) {
				return {
					...state,
					fields: clearOtherRelationshipError(
						{
							...fields,
							[event.field]: {
								text: event.text,
								error: validation.code,
							},
						},
						event.field,
					),
				};
			}

			return {
				...state,
				fields: normalizeRatioFields(fields, {
					[event.field]: validation,
				}).fields,
			};
		}
		case "ratio-committed": {
			const currentField = state.fields[event.field];
			const validation = validateRatioText(currentField.text);

			if (!validation.valid) {
				const fields = clearOtherRelationshipError(
					{
						...state.fields,
						[event.field]: {
							text: currentField.text.trim(),
							error: validation.code,
						},
					},
					event.field,
				);

				return {
					...state,
					fields,
					frozen: true,
				};
			}

			const fields = {
				...state.fields,
				[event.field]: {
					text: validation.formatted,
					error: null,
				},
			};
			const result = normalizeRatioFields(fields, {
				[event.field]: validation,
			});

			if (result.ratios === null) {
				return {
					...state,
					fields: result.fields,
					frozen: true,
				};
			}

			return {
				...state,
				fields: {
					launch: {
						text: result.ratios.launch.formatted,
						error: null,
					},
					topSpeed: {
						text: result.ratios.topSpeed.formatted,
						error: null,
					},
				},
				committed: {
					launchRatio: result.ratios.launch.value,
					topSpeedRatio: result.ratios.topSpeed.value,
					gearCount: state.gearCount,
					highGearDensityPercent: state.highGearDensityPercent,
					shiftRpm: state.shiftRpm,
				},
				frozen: false,
			};
		}
	}
}
