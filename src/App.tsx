import { useMemo, useState } from "react";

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
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";

const GEAR_COUNT_OPTIONS = [3, 4, 5, 6, 7, 8, 9, 10];
const DEFAULT_GEAR_COUNT = 6;
const DEFAULT_UNIFORMITY_PERCENT = 50;
const DEFAULT_SHIFT_RPM = 9000;
const EMPTY_VALUE = "—";

const numberFormatter = new Intl.NumberFormat("en-US");

type GearRow = {
	gear: string;
	ratio: string;
	shiftAfterRpm: string;
};

function formatNumber(value: number) {
	return numberFormatter.format(value);
}

function parsePositiveDecimal(value: string) {
	const parsed = Number(value.trim());

	return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function roundGearRatio(value: number) {
	return Math.round(value * 100) / 100;
}

function buildEmptyRows(gearCount: number): GearRow[] {
	return Array.from({ length: gearCount }, (_, index) => ({
		gear: `${index + 1}단`,
		ratio: EMPTY_VALUE,
		shiftAfterRpm: EMPTY_VALUE,
	}));
}

function calculateRows({
	firstGearRatio,
	lastGearRatio,
	gearCount,
	uniformityPercent,
	shiftRpm,
}: {
	firstGearRatio: number | null;
	lastGearRatio: number | null;
	gearCount: number;
	uniformityPercent: number;
	shiftRpm: number;
}): GearRow[] {
	if (firstGearRatio === null || lastGearRatio === null) {
		return buildEmptyRows(gearCount);
	}

	const q = 0.5 + uniformityPercent * 0.005;
	const roundedRatios = Array.from({ length: gearCount }, (_, index) => {
		const p =
			q === 1
				? index / (gearCount - 1)
				: (1 - q ** index) / (1 - q ** (gearCount - 1));
		const rawRatio = firstGearRatio * (lastGearRatio / firstGearRatio) ** p;

		return roundGearRatio(rawRatio);
	});

	return roundedRatios.map((ratio, index) => ({
		gear: `${index + 1}단`,
		ratio: ratio.toFixed(2),
		shiftAfterRpm:
			index === 0
				? EMPTY_VALUE
				: formatNumber(
						Math.round(shiftRpm * (ratio / roundedRatios[index - 1])),
					),
	}));
}

function App() {
	const [firstGearRatio, setFirstGearRatio] = useState("");
	const [lastGearRatio, setLastGearRatio] = useState("");
	const [gearCount, setGearCount] = useState(DEFAULT_GEAR_COUNT);
	const [uniformityPercent, setUniformityPercent] = useState(
		DEFAULT_UNIFORMITY_PERCENT,
	);
	const [shiftRpm, setShiftRpm] = useState(DEFAULT_SHIFT_RPM);

	const rows = useMemo(
		() =>
			calculateRows({
				firstGearRatio: parsePositiveDecimal(firstGearRatio),
				lastGearRatio: parsePositiveDecimal(lastGearRatio),
				gearCount,
				uniformityPercent,
				shiftRpm,
			}),
		[firstGearRatio, lastGearRatio, gearCount, uniformityPercent, shiftRpm],
	);

	return (
		<main className="min-h-svh p-6">
			<section
				aria-labelledby="app-title"
				className="mx-auto max-w-4xl space-y-6"
			>
				<h1 id="app-title">LazyGearing</h1>

				<div className="grid gap-4 md:grid-cols-2">
					<div className="space-y-2">
						<Label htmlFor="first-gear-ratio">1단 기어비</Label>
						<Input
							id="first-gear-ratio"
							inputMode="decimal"
							placeholder="2.89"
							type="text"
							value={firstGearRatio}
							onChange={(event) => setFirstGearRatio(event.target.value)}
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor="last-gear-ratio">마지막 단 기어비</Label>
						<Input
							id="last-gear-ratio"
							inputMode="decimal"
							placeholder="0.78"
							type="text"
							value={lastGearRatio}
							onChange={(event) => setLastGearRatio(event.target.value)}
						/>
					</div>

					<div className="space-y-2">
						<Label id="gear-count-label">기어 수</Label>
						<Select
							value={String(gearCount)}
							onValueChange={(value) => setGearCount(Number(value))}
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
								setUniformityPercent(value[0] ?? DEFAULT_UNIFORMITY_PERCENT)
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
								setShiftRpm(value[0] ?? DEFAULT_SHIFT_RPM)
							}
						/>
					</div>
				</div>

				<Table aria-label="기어비 계산 결과">
					<TableHeader>
						<TableRow>
							<TableHead>기어</TableHead>
							<TableHead className="text-right">기어비</TableHead>
							<TableHead className="text-right">변속 후 RPM</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{rows.map((row) => (
							<TableRow key={row.gear}>
								<TableCell>{row.gear}</TableCell>
								<TableCell className="text-right">{row.ratio}</TableCell>
								<TableCell className="text-right">
									{row.shiftAfterRpm}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</section>
		</main>
	);
}

export default App;
