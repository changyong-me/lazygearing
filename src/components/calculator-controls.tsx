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
	DEFAULT_GEAR_PLAN_SPEC,
	USED_GEAR_COUNT_OPTIONS,
} from "@/domain/gearing";
import type { RatioErrorCode } from "@/domain/ratio-input";
import { formatNumber } from "@/lib/format";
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
	"out-of-range": "0.48부터 6.00까지 입력하세요",
	"below-top-speed": "탑 스피드 기어비 이상을 입력하세요",
	"above-launch": "런치 기어비 이하를 입력하세요",
};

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
			<Field data-invalid={state.fields.launch.error ? true : undefined}>
				<FieldLabel htmlFor="launch-gear-ratio">런치 기어비</FieldLabel>
				<Input
					aria-describedby={
						state.fields.launch.error ? "launch-gear-ratio-error" : undefined
					}
					aria-invalid={state.fields.launch.error ? true : undefined}
					id="launch-gear-ratio"
					inputMode="decimal"
					type="text"
					value={state.fields.launch.text}
					onBlur={() => dispatch({ type: "ratio-committed", field: "launch" })}
					onChange={handleGearRatioInputChange("launch")}
					onKeyDown={handleGearRatioKeyDown("launch")}
				/>
				{state.fields.launch.error ? (
					<FieldError id="launch-gear-ratio-error">
						{RATIO_ERROR_MESSAGES[state.fields.launch.error]}
					</FieldError>
				) : null}
			</Field>

			<Field data-invalid={state.fields.topSpeed.error ? true : undefined}>
				<FieldLabel htmlFor="top-speed-gear-ratio">탑 스피드 기어비</FieldLabel>
				<Input
					aria-describedby={
						state.fields.topSpeed.error
							? "top-speed-gear-ratio-error"
							: undefined
					}
					aria-invalid={state.fields.topSpeed.error ? true : undefined}
					id="top-speed-gear-ratio"
					inputMode="decimal"
					type="text"
					value={state.fields.topSpeed.text}
					onBlur={() =>
						dispatch({ type: "ratio-committed", field: "topSpeed" })
					}
					onChange={handleGearRatioInputChange("topSpeed")}
					onKeyDown={handleGearRatioKeyDown("topSpeed")}
				/>
				{state.fields.topSpeed.error ? (
					<FieldError id="top-speed-gear-ratio-error">
						{RATIO_ERROR_MESSAGES[state.fields.topSpeed.error]}
					</FieldError>
				) : null}
			</Field>

			<Field>
				<FieldLabel id="used-gear-count-label">사용 기어 수</FieldLabel>
				<ToggleGroup
					type="single"
					variant="segmented"
					aria-labelledby="used-gear-count-label"
					className="grid w-full grid-cols-4"
					value={String(state.gearCount)}
					onValueChange={(value) => {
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

			<Field>
				<div className="flex items-baseline justify-between gap-2">
					<FieldLabel>고단 밀집도</FieldLabel>
					<span className="text-xs text-muted-foreground tabular-nums">
						{state.highGearDensityPercent}%
					</span>
				</div>
				<Slider
					aria-label="고단 밀집도"
					max={100}
					min={0}
					step={1}
					value={[state.highGearDensityPercent]}
					onValueChange={(value) =>
						dispatch({
							type: "density-changed",
							highGearDensityPercent:
								value[0] ?? DEFAULT_GEAR_PLAN_SPEC.highGearDensityPercent,
						})
					}
				/>
			</Field>

			<Field>
				<div className="flex items-baseline justify-between gap-2">
					<FieldLabel>변속 RPM</FieldLabel>
					<span className="text-xs text-muted-foreground tabular-nums">
						{formatNumber(state.shiftRpm)}
					</span>
				</div>
				<Slider
					aria-label="변속 RPM"
					max={16000}
					min={2000}
					step={100}
					value={[state.shiftRpm]}
					onValueChange={(value) =>
						dispatch({
							type: "shift-rpm-changed",
							shiftRpm: value[0] ?? DEFAULT_GEAR_PLAN_SPEC.shiftRpm,
						})
					}
				/>
			</Field>
		</FieldGroup>
	);
}
