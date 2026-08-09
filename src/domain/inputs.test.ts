import { describe, expect, it } from "vitest";

import {
	clampGearCount,
	clampHighGearDensityPercent,
	clampShiftRpm,
	validateRatioRelationship,
} from "@/domain/inputs";

describe("validateRatioRelationship", () => {
	it("rejects a launch ratio below the top speed ratio, marking both fields", () => {
		expect(validateRatioRelationship(2.5, 3.0)).toEqual({
			launch: "below-top-speed",
			topSpeed: "above-launch",
		});
	});

	it("accepts a launch ratio above the top speed ratio", () => {
		expect(validateRatioRelationship(4.13, 2.89)).toBeNull();
	});

	it("accepts equal launch and top speed ratios", () => {
		expect(validateRatioRelationship(3.0, 3.0)).toBeNull();
	});
});

describe("clamping", () => {
	it("keeps in-range values unchanged", () => {
		expect(clampGearCount(6)).toBe(6);
		expect(clampHighGearDensityPercent(50)).toBe(50);
		expect(clampShiftRpm(9000)).toBe(9000);
	});

	it("clamps out-of-range values to the nearest bound", () => {
		expect(clampGearCount(1)).toBe(3);
		expect(clampGearCount(99)).toBe(10);
		expect(clampHighGearDensityPercent(-10)).toBe(0);
		expect(clampHighGearDensityPercent(150)).toBe(100);
		expect(clampShiftRpm(500)).toBe(2000);
		expect(clampShiftRpm(20000)).toBe(16000);
	});

	it("snaps a fractional gear count to the nearest offered option", () => {
		expect(clampGearCount(5.4)).toBe(5);
	});

	it("falls back to the defaults for NaN and clamps infinities", () => {
		expect(clampGearCount(Number.NaN)).toBe(6);
		expect(clampHighGearDensityPercent(Number.NaN)).toBe(50);
		expect(clampShiftRpm(Number.POSITIVE_INFINITY)).toBe(16000);
		expect(clampShiftRpm(Number.NaN)).toBe(9000);
	});
});
