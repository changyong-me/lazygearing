import { useEffect, useMemo, useState } from "react";

import { CalculatorControls } from "@/components/calculator-controls";
import { GearRatioGraph } from "@/components/gear-ratio-graph";
import { GearRatioResultTable } from "@/components/gear-ratio-result-table";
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
		<main className="min-h-svh p-6">
			<section
				aria-labelledby="app-title"
				className="mx-auto flex max-w-4xl flex-col gap-6"
			>
				<h1 id="app-title">LazyGearing</h1>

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

				<div className="flex flex-col gap-4">
					<GearRatioGraph
						gearRatios={displayedCalculation.calculation.roundedRatios}
						shiftRpm={displayedCalculation.shiftRpm}
					/>

					<GearRatioResultTable rows={rows} />
				</div>
			</section>
		</main>
	);
}

export default App;
