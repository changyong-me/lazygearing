import { describe, expect, it } from "vitest";

import { calculateResult, DEFAULT_CALCULATOR_INPUTS } from "@/domain/gearing";

import { buildGraphModel } from "./gear-graph-model";

const PLOT_LEFT = 64;
const PLOT_BOTTOM = 492;
const PLOT_WIDTH = 800;
const PLOT_HEIGHT = 480;

describe("buildGraphModel", () => {
	it("builds graph geometry from the default gear result", () => {
		const model = buildGraphModel(calculateResult(DEFAULT_CALCULATOR_INPUTS));

		expect(model.viewBox).toBe("0 0 876 504");
		expect(model.redlineY).toBe(60);
		expect(model.yAxisLabels.map((label) => label.text)).toEqual([
			"0",
			"5",
			"10",
		]);
		expect(model.yAxisLabels[0]?.y).toBe(PLOT_BOTTOM);
		expect(model.gridLineYs).toHaveLength(7);
		expect(model.gridLineYs).toEqual([432, 372, 312, 252, 192, 132, 72]);
		expect(model.segments).toHaveLength(6);
		expect(model.segments[0]).toEqual({
			gear: 1,
			x1: PLOT_LEFT,
			y1: PLOT_BOTTOM,
			x2: expect.closeTo(PLOT_LEFT + PLOT_WIDTH * (0.78 / 2.89)),
			y2: 60,
		});
	});

	it("draws each upshift from the official post-shift RPM to the redline", () => {
		// Default inputs: maxRpm 10000, second gear postShiftRpm 5855 (official integer).
		const model = buildGraphModel(calculateResult(DEFAULT_CALCULATOR_INPUTS));
		const secondSegment = model.segments[1];
		const finalSegment = model.segments[model.segments.length - 1];

		expect(secondSegment?.x1).toBeCloseTo(
			PLOT_LEFT + PLOT_WIDTH * (0.78 / 2.89),
		);
		expect(secondSegment?.y1).toBeCloseTo(
			PLOT_BOTTOM - (5855 / 10000) * PLOT_HEIGHT,
		);
		expect(secondSegment?.y2).toBe(model.redlineY);
		expect(finalSegment?.x2).toBeCloseTo(PLOT_LEFT + PLOT_WIDTH);
		expect(finalSegment?.y2).toBe(model.redlineY);
	});

	it("scales the RPM axis so the redline sits at the 7.5/8 mark or below", () => {
		const lowShift = buildGraphModel(
			calculateResult({ ...DEFAULT_CALCULATOR_INPUTS, shiftRpm: 2000 }),
		);
		const highShift = buildGraphModel(
			calculateResult({ ...DEFAULT_CALCULATOR_INPUTS, shiftRpm: 16000 }),
		);

		// 2000 / (7.5/8) = 2133 → 3000 max; 16000 / (7.5/8) = 17067 → 18000 max.
		expect(lowShift.yAxisLabels.map((label) => label.text)).toEqual([
			"0",
			"1",
			"3",
		]);
		expect(highShift.yAxisLabels.map((label) => label.text)).toEqual([
			"0",
			"9",
			"18",
		]);
	});
});
