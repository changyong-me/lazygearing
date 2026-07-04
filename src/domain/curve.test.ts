import { describe, expect, it } from "vitest";

import { densityProgress } from "./curve";

describe("densityProgress", () => {
	it.each([
		[3, 0],
		[3, 0.5],
		[3, 1],
		[6, 0],
		[6, 0.5],
		[6, 1],
	])("returns bounded endpoints for %i gears at density %f", (gearCount, density) => {
		const progress = densityProgress(density, gearCount);

		expect(progress).toHaveLength(gearCount);
		expect(progress[0]).toBe(0);
		expect(progress[progress.length - 1]).toBe(1);
	});

	it.each([0, 0.5, 1])("is strictly increasing at density %f", (density) => {
		const progress = densityProgress(density, 6);

		for (let index = 1; index < progress.length; index += 1) {
			expect(progress[index]).toBeGreaterThan(progress[index - 1]);
		}
	});

	it("is exactly linear when density is zero", () => {
		expect(densityProgress(0, 6)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
	});
});
