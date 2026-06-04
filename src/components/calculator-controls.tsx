import type { KeyboardEvent } from "react";

import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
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
	const handleGearRatioKeyDown =
		(field: GearRatioField) => (event: KeyboardEvent<HTMLInputElement>) => {
			if (event.key === "Enter") {
				event.preventDefault();
				onGearRatioCommit(field);
			}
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
					placeholder="2.89"
					type="text"
					value={gearRatioInputs.launch.value}
					onBlur={() => onGearRatioCommit("launch")}
					onChange={(event) => onGearRatioChange("launch", event.target.value)}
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
					placeholder="0.78"
					type="text"
					value={gearRatioInputs.topSpeed.value}
					onBlur={() => onGearRatioCommit("topSpeed")}
					onChange={(event) =>
						onGearRatioChange("topSpeed", event.target.value)
					}
					onKeyDown={handleGearRatioKeyDown("topSpeed")}
				/>
				{gearRatioInputs.topSpeed.error ? (
					<FieldError id="top-speed-gear-ratio-error">
						{gearRatioInputs.topSpeed.error.message}
					</FieldError>
				) : null}
			</Field>

			<Field className="[&>[data-slot=select-trigger]]:w-full">
				<FieldLabel id="used-gear-count-label">사용 기어 수</FieldLabel>
				<Select
					value={String(usedGearCount)}
					onValueChange={(value) => onUsedGearCountChange(Number(value))}
				>
					<SelectTrigger aria-labelledby="used-gear-count-label">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectGroup>
							{USED_GEAR_COUNT_OPTIONS.map((option) => (
								<SelectItem key={option} value={String(option)}>
									{option}단
								</SelectItem>
							))}
						</SelectGroup>
					</SelectContent>
				</Select>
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
		</FieldGroup>
	);
}
