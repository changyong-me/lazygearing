import { describe, expect, it } from "vitest";
import {
	type CalculatorInputs,
	DEFAULT_CALCULATOR_INPUTS,
} from "@/domain/gearing";
import {
	type CalculatorState,
	calculatorReducer,
	initialCalculatorState,
} from "@/state/calculator";

function withState(overrides: Partial<CalculatorState>): CalculatorState {
	return {
		...initialCalculatorState,
		...overrides,
	};
}

describe("calculatorReducer", () => {
	it("stores clean ratio edits without adding an error", () => {
		const state = calculatorReducer(initialCalculatorState, {
			type: "ratio-edited",
			field: "launch",
			text: "3",
		});

		expect(state.fields.launch).toEqual({ text: "3", error: null });
		expect(state.committed).toBe(initialCalculatorState.committed);
		expect(state.frozen).toBe(false);
	});

	it("re-validates edited errored fields and updates the code", () => {
		const state = calculatorReducer(
			withState({
				fields: {
					launch: { text: "1.234", error: "too-many-decimals" },
					topSpeed: initialCalculatorState.fields.topSpeed,
				},
				frozen: true,
			}),
			{
				type: "ratio-edited",
				field: "launch",
				text: "0.47",
			},
		);

		expect(state.fields.launch).toEqual({
			text: "0.47",
			error: "out-of-range",
		});
		expect(state.frozen).toBe(true);
	});

	it("sets relationship errors and freezes when committed ratios are inverted", () => {
		const state = calculatorReducer(
			withState({
				fields: {
					launch: { text: "0.78", error: null },
					topSpeed: { text: "2.89", error: null },
				},
			}),
			{ type: "ratio-committed", field: "topSpeed" },
		);

		expect(state.fields.launch).toEqual({
			text: "0.78",
			error: "below-top-speed",
		});
		expect(state.fields.topSpeed).toEqual({
			text: "2.89",
			error: "above-launch",
		});
		expect(state.frozen).toBe(true);
		expect(state.committed).toBe(initialCalculatorState.committed);
	});

	it("clears only the other relationship error when an errored edit becomes individually invalid", () => {
		const state = calculatorReducer(
			withState({
				fields: {
					launch: { text: "0.78", error: "below-top-speed" },
					topSpeed: { text: "2.89", error: "above-launch" },
				},
				frozen: true,
			}),
			{ type: "ratio-edited", field: "launch", text: "" },
		);

		expect(state.fields.launch).toEqual({ text: "", error: "invalid-number" });
		expect(state.fields.topSpeed).toEqual({ text: "2.89", error: null });
		expect(state.frozen).toBe(true);
	});

	it("updates committed options only while not frozen", () => {
		const updatedGearCount = calculatorReducer(initialCalculatorState, {
			type: "gear-count-changed",
			gearCount: 3,
		});
		const updatedDensity = calculatorReducer(updatedGearCount, {
			type: "density-changed",
			highGearDensityPercent: 60,
		});
		const frozen = withState({
			...updatedDensity,
			frozen: true,
			committed: updatedDensity.committed,
		});
		const updatedWhileFrozen = calculatorReducer(frozen, {
			type: "shift-rpm-changed",
			shiftRpm: 16_000,
		});

		expect(updatedDensity.committed).toEqual({
			...DEFAULT_CALCULATOR_INPUTS,
			gearCount: 3,
			highGearDensityPercent: 60,
		});
		expect(updatedWhileFrozen.shiftRpm).toBe(16_000);
		expect(updatedWhileFrozen.committed).toEqual(updatedDensity.committed);
	});

	it("rebuilds committed from latest visible options after a frozen commit succeeds", () => {
		const previousCommitted: CalculatorInputs = {
			...DEFAULT_CALCULATOR_INPUTS,
			topSpeedRatio: 0.78,
		};
		const state = calculatorReducer(
			withState({
				fields: {
					launch: { text: "2.89", error: null },
					topSpeed: { text: "0.70", error: "out-of-range" },
				},
				gearCount: 3,
				highGearDensityPercent: 60,
				shiftRpm: 16_000,
				committed: previousCommitted,
				frozen: true,
			}),
			{ type: "ratio-committed", field: "topSpeed" },
		);

		expect(state.committed).toEqual({
			launchRatio: 2.89,
			topSpeedRatio: 0.7,
			gearCount: 3,
			highGearDensityPercent: 60,
			shiftRpm: 16_000,
		});
		expect(state.frozen).toBe(false);
	});

	it("formats both ratio texts after a successful commit", () => {
		const state = calculatorReducer(
			withState({
				fields: {
					launch: { text: "2", error: null },
					topSpeed: { text: "0.7", error: null },
				},
			}),
			{ type: "ratio-committed", field: "topSpeed" },
		);

		expect(state.fields.launch.text).toBe("2.00");
		expect(state.fields.topSpeed.text).toBe("0.70");
		expect(state.fields.launch.error).toBeNull();
		expect(state.fields.topSpeed.error).toBeNull();
	});

	it("trims invalid committed text, freezes, and preserves committed", () => {
		const state = calculatorReducer(initialCalculatorState, {
			type: "ratio-committed",
			field: "launch",
		});
		const invalidState = calculatorReducer(
			{
				...state,
				fields: {
					...state.fields,
					launch: { text: " 1.234 ", error: null },
				},
			},
			{ type: "ratio-committed", field: "launch" },
		);

		expect(invalidState.fields.launch).toEqual({
			text: "1.234",
			error: "too-many-decimals",
		});
		expect(invalidState.frozen).toBe(true);
		expect(invalidState.committed).toBe(state.committed);
	});
});

describe("calculatorReducer option clamping", () => {
	it("clamps an out-of-range gear count instead of poisoning the curve", () => {
		const state = calculatorReducer(initialCalculatorState, {
			type: "gear-count-changed",
			gearCount: 1,
		});

		expect(state.gearCount).toBe(3);
		expect(state.committed.gearCount).toBe(3);
	});

	it("clamps an out-of-range density", () => {
		const state = calculatorReducer(initialCalculatorState, {
			type: "density-changed",
			highGearDensityPercent: 150,
		});

		expect(state.highGearDensityPercent).toBe(100);
		expect(state.committed.highGearDensityPercent).toBe(100);
	});

	it("clamps an out-of-range shift RPM", () => {
		const state = calculatorReducer(initialCalculatorState, {
			type: "shift-rpm-changed",
			shiftRpm: 500,
		});

		expect(state.shiftRpm).toBe(2000);
		expect(state.committed.shiftRpm).toBe(2000);
	});
});
