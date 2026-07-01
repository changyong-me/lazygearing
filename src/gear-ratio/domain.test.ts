import { describe, expect, it } from "vitest";

import { calculateRows } from "./domain";

describe("calculateRows", () => {
	it("uses geometric interpolation when high gear density is zero", () => {
		const calculation = calculateRows({
			highGearDensityPercent: 0,
			launchGearRatio: 2.89,
			shiftRpm: 9000,
			topSpeedGearRatio: 0.78,
			usedGearCount: 6,
		});

		expect(calculation.roundedRatios).toEqual([
			2.89, 2.22, 1.71, 1.32, 1.01, 0.78,
		]);
		expect(calculation.rows).toEqual([
			{ gear: "1단", ratio: "2.89", shiftAfterRpm: "—" },
			{ gear: "2단", ratio: "2.22", shiftAfterRpm: "6,913" },
			{ gear: "3단", ratio: "1.71", shiftAfterRpm: "6,932" },
			{ gear: "4단", ratio: "1.32", shiftAfterRpm: "6,947" },
			{ gear: "5단", ratio: "1.01", shiftAfterRpm: "6,886" },
			{ gear: "6단", ratio: "0.78", shiftAfterRpm: "6,950" },
		]);
	});

	it("moves higher gears closer to redline as density increases", () => {
		const calculation = calculateRows({
			highGearDensityPercent: 100,
			launchGearRatio: 2.89,
			shiftRpm: 9000,
			topSpeedGearRatio: 0.78,
			usedGearCount: 6,
		});

		expect(calculation.roundedRatios).toEqual([2.89, 1.59, 1.2, 1, 0.87, 0.78]);
		expect(calculation.rows).toEqual([
			{ gear: "1단", ratio: "2.89", shiftAfterRpm: "—" },
			{ gear: "2단", ratio: "1.59", shiftAfterRpm: "4,952" },
			{ gear: "3단", ratio: "1.20", shiftAfterRpm: "6,792" },
			{ gear: "4단", ratio: "1.00", shiftAfterRpm: "7,500" },
			{ gear: "5단", ratio: "0.87", shiftAfterRpm: "7,830" },
			{ gear: "6단", ratio: "0.78", shiftAfterRpm: "8,069" },
		]);
	});
});
