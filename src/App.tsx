import { useEffect, useMemo, useState } from "react";

import { CalculatorControls } from "@/components/calculator-controls";
import { GearRatioGraph } from "@/components/gear-ratio-graph";
import { GearRatioResultTable } from "@/components/gear-ratio-result-table";
import { MStripe } from "@/components/m-stripe";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	calculateRows,
	DEFAULT_GEAR_COUNT,
	DEFAULT_SHIFT_RPM,
	DEFAULT_UNIFORMITY_PERCENT,
	type GearCalculation,
} from "@/gear-ratio/domain";
import { useGearRatioInputs } from "@/hooks/use-gear-ratio-inputs";

type DisplayedCalculation = {
	calculation: GearCalculation;
	shiftRpm: number;
};

function App() {
	const [gearCount, setGearCount] = useState(DEFAULT_GEAR_COUNT);
	const [uniformityPercent, setUniformityPercent] = useState(
		DEFAULT_UNIFORMITY_PERCENT,
	);
	const [shiftRpm, setShiftRpm] = useState(DEFAULT_SHIFT_RPM);
	const [lastValidCalculation, setLastValidCalculation] =
		useState<DisplayedCalculation | null>(null);
	const {
		commitGearRatio,
		committedGearRatios,
		gearRatioInputs,
		hasCommittedGearRatioError,
		handleGearRatioChange,
	} = useGearRatioInputs();

	const calculation = useMemo(
		() =>
			calculateRows({
				firstGearRatio: committedGearRatios?.first ?? null,
				lastGearRatio: committedGearRatios?.last ?? null,
				gearCount,
				uniformityPercent,
				shiftRpm,
			}),
		[committedGearRatios, gearCount, uniformityPercent, shiftRpm],
	);

	useEffect(() => {
		if (hasCommittedGearRatioError || calculation.roundedRatios === null) {
			return;
		}

		setLastValidCalculation({
			calculation,
			shiftRpm,
		});
	}, [calculation, hasCommittedGearRatioError, shiftRpm]);

	const displayedCalculation =
		hasCommittedGearRatioError && lastValidCalculation !== null
			? lastValidCalculation
			: { calculation, shiftRpm };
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
					<Card aria-labelledby="app-title">
						<CardHeader>
							<CardTitle>설정</CardTitle>
						</CardHeader>
						<CardContent>
							<CalculatorControls
								gearCount={gearCount}
								gearRatioInputs={gearRatioInputs}
								shiftRpm={shiftRpm}
								uniformityPercent={uniformityPercent}
								onGearCountChange={setGearCount}
								onGearRatioChange={handleGearRatioChange}
								onGearRatioCommit={commitGearRatio}
								onShiftRpmChange={setShiftRpm}
								onUniformityPercentChange={setUniformityPercent}
							/>
						</CardContent>
					</Card>

					<Card>
						<CardHeader>
							<CardTitle>결과</CardTitle>
						</CardHeader>
						<CardContent className="flex flex-col gap-8">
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
