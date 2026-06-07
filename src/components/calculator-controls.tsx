import { type ChangeEvent, type KeyboardEvent, useState } from "react";

import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { GearRatioField, GearRatioInputs } from "@/gear-ratio/domain";
import {
	DEFAULT_HIGH_GEAR_DENSITY_PERCENT,
	DEFAULT_SHIFT_RPM,
	formatNumber,
	USED_GEAR_COUNT_OPTIONS,
} from "@/gear-ratio/domain";

type CalculatorControlsProps = {
	usedGearCount: number;
	gearRatioInputs: GearRatioInputs;
	shiftRpm: number;
	highGearDensityPercent: number;
	onUsedGearCountChange: (usedGearCount: number) => void;
	onGearRatioChange: (field: GearRatioField, value: string) => void;
	onGearRatioCommit: (field: GearRatioField) => void;
	onShiftRpmChange: (shiftRpm: number) => void;
	onHighGearDensityChange: (highGearDensityPercent: number) => void;
};

export function CalculatorControls({
	usedGearCount,
	gearRatioInputs,
	shiftRpm,
	highGearDensityPercent,
	onUsedGearCountChange,
	onGearRatioChange,
	onGearRatioCommit,
	onShiftRpmChange,
	onHighGearDensityChange,
}: CalculatorControlsProps) {
	const [memo, setMemo] = useState("");

	const handleGearRatioKeyDown =
		(field: GearRatioField) => (event: KeyboardEvent<HTMLInputElement>) => {
			if (event.key === "Enter") {
				event.preventDefault();
				onGearRatioCommit(field);
			}
		};

	const handleGearRatioInputChange =
		(field: GearRatioField) => (event: ChangeEvent<HTMLInputElement>) => {
			onGearRatioChange(field, event.target.value);
		};

	return (
		<FieldGroup>
			<Field data-invalid={gearRatioInputs.launch.error ? true : undefined}>
				<FieldLabel htmlFor="launch-gear-ratio">런치 기어비</FieldLabel>
				<Input
					aria-describedby={
						gearRatioInputs.launch.error ? "launch-gear-ratio-error" : undefined
					}
					aria-invalid={gearRatioInputs.launch.error ? true : undefined}
					id="launch-gear-ratio"
					inputMode="decimal"
					type="text"
					value={gearRatioInputs.launch.value}
					onBlur={() => onGearRatioCommit("launch")}
					onChange={handleGearRatioInputChange("launch")}
					onKeyDown={handleGearRatioKeyDown("launch")}
				/>
				{gearRatioInputs.launch.error ? (
					<FieldError id="launch-gear-ratio-error">
						{gearRatioInputs.launch.error.message}
					</FieldError>
				) : null}
			</Field>

			<Field data-invalid={gearRatioInputs.topSpeed.error ? true : undefined}>
				<FieldLabel htmlFor="top-speed-gear-ratio">탑 스피드 기어비</FieldLabel>
				<Input
					aria-describedby={
						gearRatioInputs.topSpeed.error
							? "top-speed-gear-ratio-error"
							: undefined
					}
					aria-invalid={gearRatioInputs.topSpeed.error ? true : undefined}
					id="top-speed-gear-ratio"
					inputMode="decimal"
					type="text"
					value={gearRatioInputs.topSpeed.value}
					onBlur={() => onGearRatioCommit("topSpeed")}
					onChange={handleGearRatioInputChange("topSpeed")}
					onKeyDown={handleGearRatioKeyDown("topSpeed")}
				/>
				{gearRatioInputs.topSpeed.error ? (
					<FieldError id="top-speed-gear-ratio-error">
						{gearRatioInputs.topSpeed.error.message}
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
					value={String(usedGearCount)}
					onValueChange={(value) => {
						if (value) {
							onUsedGearCountChange(Number(value));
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
						{highGearDensityPercent}%
					</span>
				</div>
				<Slider
					aria-label="고단 밀집도"
					max={100}
					min={0}
					step={1}
					value={[highGearDensityPercent]}
					onValueChange={(value) =>
						onHighGearDensityChange(
							value[0] ?? DEFAULT_HIGH_GEAR_DENSITY_PERCENT,
						)
					}
				/>
			</Field>

			<Field>
				<div className="flex items-baseline justify-between gap-2">
					<FieldLabel>변속 RPM</FieldLabel>
					<span className="text-xs text-muted-foreground tabular-nums">
						{formatNumber(shiftRpm)}
					</span>
				</div>
				<Slider
					aria-label="변속 RPM"
					max={15000}
					min={3000}
					step={100}
					value={[shiftRpm]}
					onValueChange={(value) =>
						onShiftRpmChange(value[0] ?? DEFAULT_SHIFT_RPM)
					}
				/>
			</Field>

			<Field>
				<FieldLabel htmlFor="mingyu-memo">민규 전용 메모</FieldLabel>
				<Input
					id="mingyu-memo"
					type="text"
					value={memo}
					onChange={(event) => setMemo(event.target.value)}
				/>
			</Field>
		</FieldGroup>
	);
}
