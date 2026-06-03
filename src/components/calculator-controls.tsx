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
	DEFAULT_SHIFT_RPM,
	DEFAULT_UNIFORMITY_PERCENT,
	formatNumber,
	GEAR_COUNT_OPTIONS,
} from "@/gear-ratio/domain";

type CalculatorControlsProps = {
	gearCount: number;
	gearRatioInputs: GearRatioInputs;
	shiftRpm: number;
	uniformityPercent: number;
	onGearCountChange: (gearCount: number) => void;
	onGearRatioChange: (field: GearRatioField, value: string) => void;
	onGearRatioCommit: (field: GearRatioField) => void;
	onShiftRpmChange: (shiftRpm: number) => void;
	onUniformityPercentChange: (uniformityPercent: number) => void;
};

export function CalculatorControls({
	gearCount,
	gearRatioInputs,
	shiftRpm,
	uniformityPercent,
	onGearCountChange,
	onGearRatioChange,
	onGearRatioCommit,
	onShiftRpmChange,
	onUniformityPercentChange,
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
			<Field data-invalid={gearRatioInputs.first.error ? true : undefined}>
				<FieldLabel htmlFor="first-gear-ratio">1단 기어비</FieldLabel>
				<Input
					aria-describedby={
						gearRatioInputs.first.error ? "first-gear-ratio-error" : undefined
					}
					aria-invalid={gearRatioInputs.first.error ? true : undefined}
					id="first-gear-ratio"
					inputMode="decimal"
					placeholder="2.89"
					type="text"
					value={gearRatioInputs.first.value}
					onBlur={() => onGearRatioCommit("first")}
					onChange={(event) => onGearRatioChange("first", event.target.value)}
					onKeyDown={handleGearRatioKeyDown("first")}
				/>
				{gearRatioInputs.first.error ? (
					<FieldError id="first-gear-ratio-error">
						{gearRatioInputs.first.error.message}
					</FieldError>
				) : null}
			</Field>

			<Field data-invalid={gearRatioInputs.last.error ? true : undefined}>
				<FieldLabel htmlFor="last-gear-ratio">마지막 단 기어비</FieldLabel>
				<Input
					aria-describedby={
						gearRatioInputs.last.error ? "last-gear-ratio-error" : undefined
					}
					aria-invalid={gearRatioInputs.last.error ? true : undefined}
					id="last-gear-ratio"
					inputMode="decimal"
					placeholder="0.78"
					type="text"
					value={gearRatioInputs.last.value}
					onBlur={() => onGearRatioCommit("last")}
					onChange={(event) => onGearRatioChange("last", event.target.value)}
					onKeyDown={handleGearRatioKeyDown("last")}
				/>
				{gearRatioInputs.last.error ? (
					<FieldError id="last-gear-ratio-error">
						{gearRatioInputs.last.error.message}
					</FieldError>
				) : null}
			</Field>

			<Field className="[&>[data-slot=select-trigger]]:w-full">
				<FieldLabel id="gear-count-label">기어 수</FieldLabel>
				<Select
					value={String(gearCount)}
					onValueChange={(value) => onGearCountChange(Number(value))}
				>
					<SelectTrigger aria-labelledby="gear-count-label">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectGroup>
							{GEAR_COUNT_OPTIONS.map((option) => (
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
					<FieldLabel>균일도</FieldLabel>
					<span className="text-xs text-muted-foreground tabular-nums">
						{uniformityPercent}%
					</span>
				</div>
				<Slider
					aria-label="균일도"
					max={100}
					min={0}
					step={1}
					value={[uniformityPercent]}
					onValueChange={(value) =>
						onUniformityPercentChange(value[0] ?? DEFAULT_UNIFORMITY_PERCENT)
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
