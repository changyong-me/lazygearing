import { describe, expect, it } from "vitest";

import { calculateResult, DEFAULT_CALCULATOR_INPUTS } from "@/domain/gearing";

import { buildGraphModel } from "./gear-graph-model";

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
		expect(model.yAxisLabels[0]?.y).toBe(492);
		expect(model.gridLineYs).toHaveLength(7);
		expect(model.gridLineYs).toEqual([432, 372, 312, 252, 192, 132, 72]);
		expect(model.segments).toHaveLength(6);
		expect(model.segments[0]).toEqual({
			gear: 1,
			x1: 64,
			y1: 492,
			x2: expect.closeTo(64 + 800 * (0.78 / 2.89)),
			y2: 60,
		});
	});
});
