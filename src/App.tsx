import { useEffect, useMemo, useState } from "react";

import { CalculatorControls } from "@/components/calculator-controls";
import { GearRatioGraph } from "@/components/gear-ratio-graph";
import { GearRatioResultTable } from "@/components/gear-ratio-result-table";
import { MStripe } from "@/components/m-stripe";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
	calculateRows,
	DEFAULT_HIGH_GEAR_DENSITY_PERCENT,
	DEFAULT_SHIFT_RPM,
	DEFAULT_USED_GEAR_COUNT,
	type GearCalculation,
} from "@/gear-ratio/domain";
import { useGearRatioInputs } from "@/hooks/use-gear-ratio-inputs";

type DisplayedCalculation = {
	calculation: GearCalculation;
	shiftRpm: number;
};

type CalculationSnapshot = {
	launchGearRatio: number;
	topSpeedGearRatio: number;
	usedGearCount: number;
	highGearDensityPercent: number;
	shiftRpm: number;
};

function App() {
	const [usedGearCount, setUsedGearCount] = useState(DEFAULT_USED_GEAR_COUNT);
	const [highGearDensityPercent, setHighGearDensity] = useState(
		DEFAULT_HIGH_GEAR_DENSITY_PERCENT,
	);
	const [shiftRpm, setShiftRpm] = useState(DEFAULT_SHIFT_RPM);
	const [lastValidCalculation, setLastValidCalculation] =
		useState<DisplayedCalculation | null>(null);
	const {
		commitGearRatio,
		gearRatioInputs,
		hasCommittedGearRatioError,
		handleGearRatioChange,
		successfulGearRatioSnapshot,
	} = useGearRatioInputs();

	const calculationSnapshot = useMemo<CalculationSnapshot | null>(() => {
		if (successfulGearRatioSnapshot === null) {
			return null;
		}

		return {
			...successfulGearRatioSnapshot,
			usedGearCount,
			highGearDensityPercent,
			shiftRpm,
		};
	}, [
		highGearDensityPercent,
		shiftRpm,
		successfulGearRatioSnapshot,
		usedGearCount,
	]);

	const currentCalculation = useMemo<DisplayedCalculation>(() => {
		const calculationInput =
			calculationSnapshot ??
			({
				launchGearRatio: null,
				topSpeedGearRatio: null,
				usedGearCount,
				highGearDensityPercent,
				shiftRpm,
			} as const);

		return {
			calculation: calculateRows(calculationInput),
			shiftRpm: calculationInput.shiftRpm,
		};
	}, [calculationSnapshot, usedGearCount, highGearDensityPercent, shiftRpm]);

	const currentCalculationRows = currentCalculation.calculation.roundedRatios;

	useEffect(() => {
		if (
			hasCommittedGearRatioError ||
			calculationSnapshot === null ||
			currentCalculationRows === null
		) {
			return;
		}

		setLastValidCalculation(currentCalculation);
	}, [
		calculationSnapshot,
		currentCalculation,
		currentCalculationRows,
		hasCommittedGearRatioError,
	]);

	const displayedCalculation =
		hasCommittedGearRatioError && lastValidCalculation !== null
			? lastValidCalculation
			: currentCalculation;
	const rows = displayedCalculation.calculation.rows;

	return (
		<main className="min-h-svh bg-background">
			<div className="mx-auto flex max-w-5xl flex-col gap-10 px-6 py-10 md:py-16">
				<header className="flex flex-col gap-4">
					<MStripe className="w-16" />
					<div className="flex flex-col gap-2">
						<h1
							className="font-heading text-4xl font-bold tracking-normal uppercase md:text-5xl"
							id="app-title"
						>
							LazyGearing
						</h1>
						<p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
							Gear Ratio Calculator
						</p>
					</div>
				</header>

				<div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
					<div className="flex flex-col gap-6">
						<Card aria-labelledby="app-title">
							<CardHeader>
								<CardTitle>입력</CardTitle>
							</CardHeader>
							<CardContent>
								<CalculatorControls
									usedGearCount={usedGearCount}
									gearRatioInputs={gearRatioInputs}
									shiftRpm={shiftRpm}
									highGearDensityPercent={highGearDensityPercent}
									onUsedGearCountChange={setUsedGearCount}
									onGearRatioChange={handleGearRatioChange}
									onGearRatioCommit={commitGearRatio}
									onShiftRpmChange={setShiftRpm}
									onHighGearDensityChange={setHighGearDensity}
								/>
							</CardContent>
						</Card>
						<Card className="flex-1">
							<CardHeader>
								<CardTitle id="memo-label">메모</CardTitle>
							</CardHeader>
							<CardContent className="flex flex-1 flex-col">
								<Textarea
									aria-labelledby="memo-label"
									className="grow shrink-0"
								/>
							</CardContent>
						</Card>
					</div>

					<Card>
						<CardHeader>
							<CardTitle>결과</CardTitle>
						</CardHeader>
						<CardContent className="flex flex-col gap-4">
							<GearRatioGraph
								gearRatios={displayedCalculation.calculation.roundedRatios}
								shiftRpm={displayedCalculation.shiftRpm}
							/>
							<GearRatioResultTable rows={rows} />
						</CardContent>
					</Card>
				</div>
			</div>
		</main>
	);
}

export default App;
