import type { KeyboardEvent, Ref } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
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

type CommitSource = "blur" | "enter";

type CalculatorControlsProps = {
	firstGearRatioRef: Ref<HTMLInputElement>;
	gearCount: number;
	gearRatioInputs: GearRatioInputs;
	lastGearRatioRef: Ref<HTMLInputElement>;
	shiftRpm: number;
	uniformityPercent: number;
	onGearCountChange: (gearCount: number) => void;
	onGearRatioChange: (field: GearRatioField, value: string) => void;
	onGearRatioCommit: (field: GearRatioField, source: CommitSource) => void;
	onShiftRpmChange: (shiftRpm: number) => void;
	onUniformityPercentChange: (uniformityPercent: number) => void;
};

export function CalculatorControls({
	firstGearRatioRef,
	gearCount,
	gearRatioInputs,
	lastGearRatioRef,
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
				onGearRatioCommit(field, "enter");
			}
		};

	return (
		<div className="grid gap-4 md:grid-cols-2">
			<div className="space-y-2">
				<Label htmlFor="first-gear-ratio">1단 기어비</Label>
				<Input
					aria-describedby={
						gearRatioInputs.first.error ? "first-gear-ratio-error" : undefined
					}
					aria-invalid={gearRatioInputs.first.error ? true : undefined}
					id="first-gear-ratio"
					inputMode="decimal"
					placeholder="2.89"
					ref={firstGearRatioRef}
					type="text"
					value={gearRatioInputs.first.value}
					onBlur={() => onGearRatioCommit("first", "blur")}
					onChange={(event) => onGearRatioChange("first", event.target.value)}
					onKeyDown={handleGearRatioKeyDown("first")}
				/>
				{gearRatioInputs.first.error ? (
					<p id="first-gear-ratio-error" className="text-sm text-destructive">
						{gearRatioInputs.first.error.message}
					</p>
				) : null}
			</div>

			<div className="space-y-2">
				<Label htmlFor="last-gear-ratio">마지막 단 기어비</Label>
				<Input
					aria-describedby={
						gearRatioInputs.last.error ? "last-gear-ratio-error" : undefined
					}
					aria-invalid={gearRatioInputs.last.error ? true : undefined}
					id="last-gear-ratio"
					inputMode="decimal"
					placeholder="0.78"
					ref={lastGearRatioRef}
					type="text"
					value={gearRatioInputs.last.value}
					onBlur={() => onGearRatioCommit("last", "blur")}
					onChange={(event) => onGearRatioChange("last", event.target.value)}
					onKeyDown={handleGearRatioKeyDown("last")}
				/>
				{gearRatioInputs.last.error ? (
					<p id="last-gear-ratio-error" className="text-sm text-destructive">
						{gearRatioInputs.last.error.message}
					</p>
				) : null}
			</div>

			<div className="space-y-2">
				<Label id="gear-count-label">기어 수</Label>
				<Select
					value={String(gearCount)}
					onValueChange={(value) => onGearCountChange(Number(value))}
				>
					<SelectTrigger aria-labelledby="gear-count-label">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{GEAR_COUNT_OPTIONS.map((option) => (
							<SelectItem key={option} value={String(option)}>
								{option}단
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>

			<div className="space-y-2">
				<Label>균일도 {uniformityPercent}%</Label>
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
			</div>

			<div className="space-y-2 md:col-span-2">
				<Label>변속 RPM {formatNumber(shiftRpm)}</Label>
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
			</div>
		</div>
	);
}
