import type { ChangeEvent, Dispatch, KeyboardEvent } from "react";

import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
	HIGH_GEAR_DENSITY_BOUNDS,
	MAX_GEAR_RATIO,
	MIN_GEAR_RATIO,
	type RatioErrorCode,
	SHIFT_RPM_BOUNDS,
	USED_GEAR_COUNT_OPTIONS,
} from "@/domain/inputs";
import { formatRatio, formatRpm } from "@/lib/format";
import type {
	CalculatorEvent,
	CalculatorState,
	RatioFieldId,
} from "@/state/calculator";

type CalculatorControlsProps = {
	state: CalculatorState;
	dispatch: Dispatch<CalculatorEvent>;
};

const RATIO_ERROR_MESSAGES: Record<RatioErrorCode, string> = {
	"invalid-number": "올바른 숫자를 입력하세요",
	"too-many-decimals": "소수점 둘째 자리까지 입력하세요",
	"out-of-range": `${formatRatio(MIN_GEAR_RATIO)}부터 ${formatRatio(MAX_GEAR_RATIO)}까지 입력하세요`,
	"below-top-speed": "탑 스피드 기어비 이상을 입력하세요",
	"above-launch": "런치 기어비 이하를 입력하세요",
};

const RATIO_FIELD_CONFIGS: {
	id: RatioFieldId;
	htmlId: string;
	label: string;
}[] = [
	{ id: "launch", htmlId: "launch-gear-ratio", label: "런치 기어비" },
	{ id: "topSpeed", htmlId: "top-speed-gear-ratio", label: "탑 스피드 기어비" },
];

type LabeledSliderProps = {
	label: string;
	labelId: string;
	min: number;
	max: number;
	step: number;
	value: number;
	displayValue: string;
	onValueChange: (value: number) => void;
};

function LabeledSlider({
	label,
	labelId,
	min,
	max,
	step,
	value,
	displayValue,
	onValueChange,
}: LabeledSliderProps) {
	return (
		<Field>
			<div className="flex items-baseline justify-between gap-2">
				<FieldLabel id={labelId}>{label}</FieldLabel>
				<span className="text-xs text-muted-foreground tabular-nums">
					{displayValue}
				</span>
			</div>
			<Slider
				aria-labelledby={labelId}
				max={max}
				min={min}
				step={step}
				value={[value]}
				onValueChange={(next) =>
					onValueChange(Array.isArray(next) ? (next[0] ?? value) : next)
				}
			/>
		</Field>
	);
}

export function CalculatorControls({
	state,
	dispatch,
}: CalculatorControlsProps) {
	const handleGearRatioKeyDown =
		(field: RatioFieldId) => (event: KeyboardEvent<HTMLInputElement>) => {
			if (event.key === "Enter") {
				event.preventDefault();
				dispatch({ type: "ratio-committed", field });
			}
		};

	const handleGearRatioInputChange =
		(field: RatioFieldId) => (event: ChangeEvent<HTMLInputElement>) => {
			dispatch({
				type: "ratio-edited",
				field,
				text: event.target.value,
			});
		};

	return (
		<FieldGroup>
			{RATIO_FIELD_CONFIGS.map(({ id, htmlId, label }) => {
				const error = state.fields[id].error;

				return (
					<Field data-invalid={error ? true : undefined} key={id}>
						<FieldLabel htmlFor={htmlId}>{label}</FieldLabel>
						<Input
							aria-describedby={error ? `${htmlId}-error` : undefined}
							aria-invalid={error ? true : undefined}
							id={htmlId}
							inputMode="decimal"
							type="text"
							value={state.fields[id].text}
							onBlur={() => dispatch({ type: "ratio-committed", field: id })}
							onChange={handleGearRatioInputChange(id)}
							onKeyDown={handleGearRatioKeyDown(id)}
						/>
						{error ? (
							<FieldError id={`${htmlId}-error`}>
								{RATIO_ERROR_MESSAGES[error]}
							</FieldError>
						) : null}
					</Field>
				);
			})}

			<Field>
				<FieldLabel id="used-gear-count-label">사용 기어 수</FieldLabel>
				<ToggleGroup
					variant="segmented"
					aria-labelledby="used-gear-count-label"
					className="grid w-full grid-cols-4"
					value={[String(state.gearCount)]}
					onValueChange={(values) => {
						const value = values[0];
						if (value) {
							dispatch({
								type: "gear-count-changed",
								gearCount: Number(value),
							});
						}
					}}
				>
					{USED_GEAR_COUNT_OPTIONS.map((option) => (
						<ToggleGroupItem key={option} value={String(option)}>
							{option}단
						</ToggleGroupItem>
					))}
				</ToggleGroup>
			</Field>

			<LabeledSlider
				displayValue={`${state.highGearDensityPercent}%`}
				label="고단 밀집도"
				labelId="high-gear-density-label"
				max={HIGH_GEAR_DENSITY_BOUNDS.max}
				min={HIGH_GEAR_DENSITY_BOUNDS.min}
				step={HIGH_GEAR_DENSITY_BOUNDS.step}
				value={state.highGearDensityPercent}
				onValueChange={(highGearDensityPercent) =>
					dispatch({
						type: "density-changed",
						highGearDensityPercent,
					})
				}
			/>

			<LabeledSlider
				displayValue={formatRpm(state.shiftRpm)}
				label="변속 RPM"
				labelId="shift-rpm-label"
				max={SHIFT_RPM_BOUNDS.max}
				min={SHIFT_RPM_BOUNDS.min}
				step={SHIFT_RPM_BOUNDS.step}
				value={state.shiftRpm}
				onValueChange={(shiftRpm) =>
					dispatch({
						type: "shift-rpm-changed",
						shiftRpm,
					})
				}
			/>
		</FieldGroup>
	);
}
