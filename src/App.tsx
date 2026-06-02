import { useMemo, useState } from "react";

import { CalculatorControls } from "@/components/calculator-controls";
import { GearRatioGraph } from "@/components/gear-ratio-graph";
import { GearRatioResultTable } from "@/components/gear-ratio-result-table";
import {
	calculateRows,
	DEFAULT_GEAR_COUNT,
	DEFAULT_SHIFT_RPM,
	DEFAULT_UNIFORMITY_PERCENT,
} from "@/gear-ratio/domain";
import { useGearRatioInputs } from "@/hooks/use-gear-ratio-inputs";

function App() {
	const [gearCount, setGearCount] = useState(DEFAULT_GEAR_COUNT);
	const [uniformityPercent, setUniformityPercent] = useState(
		DEFAULT_UNIFORMITY_PERCENT,
	);
	const [shiftRpm, setShiftRpm] = useState(DEFAULT_SHIFT_RPM);
	const {
		commitGearRatio,
		committedGearRatios,
		firstGearRatioRef,
		gearRatioInputs,
		handleGearRatioChange,
		lastGearRatioRef,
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
	const rows = calculation.rows;

	return (
		<main className="min-h-svh p-6">
			<section
				aria-labelledby="app-title"
				className="mx-auto max-w-4xl space-y-6"
			>
				<h1 id="app-title">LazyGearing</h1>

				<CalculatorControls
					firstGearRatioRef={firstGearRatioRef}
					gearCount={gearCount}
					gearRatioInputs={gearRatioInputs}
					lastGearRatioRef={lastGearRatioRef}
					shiftRpm={shiftRpm}
					uniformityPercent={uniformityPercent}
					onGearCountChange={setGearCount}
					onGearRatioChange={handleGearRatioChange}
					onGearRatioCommit={commitGearRatio}
					onShiftRpmChange={setShiftRpm}
					onUniformityPercentChange={setUniformityPercent}
				/>

				<div className="space-y-4">
					<GearRatioGraph
						gearRatios={calculation.roundedRatios}
						shiftRpm={shiftRpm}
					/>

					<GearRatioResultTable rows={rows} />
				</div>
			</section>
		</main>
	);
}

export default App;
