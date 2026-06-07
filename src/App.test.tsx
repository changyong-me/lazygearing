import { render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { calculateRows, FAILURE_VALUE } from "@/gear-ratio/domain";
import { graphDimensions } from "@/gear-ratio/graph-coordinates";

import App from "./App";

const { PLOT_BOTTOM, PLOT_HEIGHT, PLOT_LEFT, PLOT_WIDTH } = graphDimensions;

function getLaunchGearRatioInput() {
	return screen.getByLabelText("런치 기어비") as HTMLInputElement;
}

function getTopSpeedGearRatioInput() {
	return screen.getByLabelText("탑 스피드 기어비") as HTMLInputElement;
}

function getGearRatioGraph() {
	return screen.getByRole("img", { name: "기어비 그래프" });
}

function getMingyuMemoInput() {
	return screen.getByLabelText("민규 전용 메모") as HTMLInputElement;
}

async function replaceGearRatioInputValue(
	user: UserEvent,
	input: HTMLInputElement,
	value: string,
) {
	await user.clear(input);

	if (value.length > 0) {
		await user.type(input, value);
	}
}

function getNumberAttribute(element: Element, attributeName: string) {
	const attributeValue = element.getAttribute(attributeName);

	if (attributeValue === null) {
		throw new Error(`Missing ${attributeName} attribute`);
	}

	return Number(attributeValue);
}

function getGraphRedlineY() {
	return getNumberAttribute(
		within(getGearRatioGraph()).getByTestId("redline"),
		"y1",
	);
}

function expectSeparatedControlValue(label: string, value: string) {
	expect(screen.getByText(label)).toBeInTheDocument();
	expect(screen.getByText(value)).toBeInTheDocument();
	expect(screen.queryByText(`${label} ${value}`)).not.toBeInTheDocument();
}

describe("App", () => {
	it("renders default gear ratio inputs with populated interpolation results", () => {
		render(<App />);

		const graph = getGearRatioGraph();
		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		expect(launchGearRatioInput).toHaveValue("2.89");
		expect(launchGearRatioInput).not.toHaveAttribute("placeholder");
		expect(topSpeedGearRatioInput).toHaveValue("0.78");
		expect(topSpeedGearRatioInput).not.toHaveAttribute("placeholder");
		expect(within(graph).getByText("RPM (×1000)")).toBeInTheDocument();
		expect(within(graph).getByText("0")).toBeInTheDocument();
		expect(within(graph).getByText("5")).toBeInTheDocument();
		expect(within(graph).getByText("10")).toBeInTheDocument();
		expect(within(graph).getAllByTestId("origin-line")).toHaveLength(2);
		expect(within(graph).getAllByTestId("rpm-grid-line")).toHaveLength(7);
		expect(within(graph).getByTestId("redline")).toBeInTheDocument();
		expect(within(graph).getAllByTestId("gear-segment")).toHaveLength(6);
		expect(screen.getAllByRole("row")).toHaveLength(7);
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.78 7,548" }),
		).toBeInTheDocument();
	});

	it("keeps memo text separate from graph and table calculations", async () => {
		const user = userEvent.setup();

		render(<App />);

		const memoInput = getMingyuMemoInput();
		const graph = getGearRatioGraph();
		const initialRows = screen
			.getAllByRole("row")
			.map((row) => row.textContent);
		const initialSegments = within(graph)
			.getAllByTestId("gear-segment")
			.map((segment) =>
				["x1", "y1", "x2", "y2"].map((name) => segment.getAttribute(name)),
			);
		const initialRedlineY = getGraphRedlineY();

		expect(memoInput).toHaveValue("");
		expect(memoInput).not.toHaveAttribute("placeholder");

		await user.type(memoInput, "민규 테스트");

		expect(memoInput).toHaveValue("민규 테스트");
		expect(screen.getAllByRole("row").map((row) => row.textContent)).toEqual(
			initialRows,
		);
		expect(
			within(getGearRatioGraph())
				.getAllByTestId("gear-segment")
				.map((segment) =>
					["x1", "y1", "x2", "y2"].map((name) => segment.getAttribute(name)),
				),
		).toEqual(initialSegments);
		expect(getGraphRedlineY()).toBeCloseTo(initialRedlineY);
	});

	it("does not select the full gear ratio value on focus or click", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		launchGearRatioInput.focus();
		await Promise.resolve();

		expect(launchGearRatioInput).toHaveFocus();
		expect(launchGearRatioInput.selectionStart).toBe(
			launchGearRatioInput.selectionEnd,
		);

		await user.click(topSpeedGearRatioInput);

		expect(topSpeedGearRatioInput).toHaveFocus();
		expect(topSpeedGearRatioInput.selectionStart).toBe(
			topSpeedGearRatioInput.selectionEnd,
		);
	});

	it("moves the graph redline when shift RPM changes", async () => {
		const user = userEvent.setup();

		render(<App />);

		const initialRedline = within(getGearRatioGraph()).getByTestId("redline");
		const initialY = getNumberAttribute(initialRedline, "y1");
		const rpmSlider = screen.getByRole("slider", { name: "변속 RPM" });

		await user.click(rpmSlider);
		await user.keyboard("{ArrowRight}".repeat(10));

		const updatedRedline = within(getGearRatioGraph()).getByTestId("redline");
		const updatedY = getNumberAttribute(updatedRedline, "y1");

		expectSeparatedControlValue("변속 RPM", "10,000");
		expect(updatedY).toBeLessThan(initialY);
		expect(updatedY).toBeCloseTo(55.64);
		expect(updatedRedline).toHaveAttribute("stroke-width", "5");
	});

	it("updates graph RPM labels from the rounded max RPM scale", async () => {
		const user = userEvent.setup();

		render(<App />);

		const rpmSlider = screen.getByRole("slider", { name: "변속 RPM" });

		await user.click(rpmSlider);
		await user.keyboard("{ArrowRight}".repeat(60));

		const graph = getGearRatioGraph();

		expectSeparatedControlValue("변속 RPM", "15,000");
		expect(within(graph).getByText("0")).toBeInTheDocument();
		expect(within(graph).getByText("8")).toBeInTheDocument();
		expect(within(graph).getByText("16")).toBeInTheDocument();
	});

	it("updates controls from the initial default calculation", async () => {
		const user = userEvent.setup();

		render(<App />);

		const initialRedlineY = getGraphRedlineY();
		const densitySlider = screen.getByRole("slider", { name: "고단 밀집도" });
		const rpmSlider = screen.getByRole("slider", { name: "변속 RPM" });

		await user.click(screen.getByRole("radio", { name: "3단" }));
		await user.click(densitySlider);
		await user.keyboard("{ArrowRight}".repeat(10));
		await user.click(rpmSlider);
		await user.keyboard("{ArrowRight}".repeat(10));

		expect(screen.getByRole("radio", { name: "3단" })).toBeChecked();
		expectSeparatedControlValue("고단 밀집도", "60%");
		expectSeparatedControlValue("변속 RPM", "10,000");
		expect(screen.getAllByRole("row")).toHaveLength(4);
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 1.40 4,844" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "3단 0.78 5,571" }),
		).toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).getAllByTestId("gear-segment"),
		).toHaveLength(3);
		expect(getGraphRedlineY()).toBeLessThan(initialRedlineY);
	});

	it("renders graph gear segments from committed rounded gear ratios", async () => {
		const user = userEvent.setup();

		render(<App />);

		await replaceGearRatioInputValue(user, getLaunchGearRatioInput(), "2.89");
		await replaceGearRatioInputValue(user, getTopSpeedGearRatioInput(), "0.78");
		await user.tab();

		const graph = getGearRatioGraph();
		const redline = within(graph).getByTestId("redline");
		const segments = within(graph).getAllByTestId("gear-segment");
		const plotLeft = PLOT_LEFT;
		const plotBottom = PLOT_BOTTOM;
		const plotWidth = PLOT_WIDTH;
		const plotHeight = PLOT_HEIGHT;
		const redlineY = getNumberAttribute(redline, "y1");
		const firstSegment = segments[0];
		const secondSegment = segments[1];
		const finalSegment = segments[segments.length - 1];

		expect(segments).toHaveLength(6);

		for (const segment of segments) {
			expect(segment).toHaveAttribute("stroke-linecap", "round");
		}

		expect(getNumberAttribute(firstSegment, "x1")).toBeCloseTo(plotLeft);
		expect(getNumberAttribute(firstSegment, "y1")).toBeCloseTo(plotBottom);
		expect(getNumberAttribute(firstSegment, "x2")).toBeCloseTo(
			plotLeft + plotWidth * (0.78 / 2.89),
		);
		expect(getNumberAttribute(firstSegment, "y2")).toBeCloseTo(redlineY);
		expect(getNumberAttribute(secondSegment, "y1")).toBeCloseTo(
			plotBottom - ((9000 * 2.01) / 2.89 / 10000) * plotHeight,
		);
		expect(getNumberAttribute(finalSegment, "x2")).toBeCloseTo(
			plotLeft + plotWidth,
		);
		expect(getNumberAttribute(finalSegment, "y2")).toBeCloseTo(redlineY);
	});

	it("calculates the default six-speed table on first load", () => {
		render(<App />);

		expect(
			screen.getByRole("heading", { name: "LazyGearing" }),
		).toBeInTheDocument();

		expectSeparatedControlValue("고단 밀집도", "50%");
		expectSeparatedControlValue("변속 RPM", "9,000");
		expect(screen.getByRole("radio", { name: "6단" })).toBeChecked();

		expect(screen.getAllByRole("row")).toHaveLength(7);

		const expectedRows = [
			["1단", "2.89", "—"],
			["2단", "2.01", "6,260"],
			["3단", "1.48", "6,627"],
			["4단", "1.15", "6,993"],
			["5단", "0.93", "7,278"],
			["6단", "0.78", "7,548"],
		];

		for (const row of expectedRows) {
			expect(
				screen.getByRole("row", {
					name: row.join(" "),
				}),
			).toBeInTheDocument();
		}
	});

	it("calculates sequential ratios from launch gear ratio and first shift drop", async () => {
		const user = userEvent.setup();

		render(<App />);

		await user.click(screen.getByRole("radio", { name: "순차 계산" }));
		await replaceGearRatioInputValue(user, getLaunchGearRatioInput(), "6.00");
		await user.tab();

		expectSeparatedControlValue("첫 변속 낙폭", "30%");
		expect(screen.queryByLabelText("탑 스피드 기어비")).not.toBeInTheDocument();
		expect(screen.getByRole("row", { name: "1단 6.00 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 4.20 6,300" }),
		).toBeInTheDocument();
	});

	it("shows calculation failure for sequential ratios outside the game range", async () => {
		const user = userEvent.setup();

		render(<App />);

		await user.click(screen.getByRole("radio", { name: "순차 계산" }));
		await user.click(screen.getByRole("radio", { name: "10단" }));
		await replaceGearRatioInputValue(user, getLaunchGearRatioInput(), "0.48");
		await user.tab();

		const firstShiftDropSlider = screen.getByRole("slider", {
			name: "첫 변속 낙폭",
		});
		const densitySlider = screen.getByRole("slider", { name: "고단 밀집도" });

		await user.click(firstShiftDropSlider);
		await user.keyboard("{ArrowRight}".repeat(20));
		await user.click(densitySlider);
		await user.keyboard("{ArrowLeft}".repeat(50));

		const graph = getGearRatioGraph();

		expect(getLaunchGearRatioInput()).toHaveValue("0.48");
		expect(getLaunchGearRatioInput()).not.toHaveAttribute("aria-invalid");
		expect(
			screen.queryByText("0.48부터 6.00까지 입력하세요"),
		).not.toBeInTheDocument();
		expect(screen.getByRole("radio", { name: "10단" })).toBeChecked();
		expectSeparatedControlValue("첫 변속 낙폭", "50%");
		expectSeparatedControlValue("고단 밀집도", "0%");
		expect(screen.getAllByRole("row")).toHaveLength(11);
		expect(
			screen.getByRole("row", { name: "1단 실패 실패" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "10단 실패 실패" }),
		).toBeInTheDocument();
		expect(screen.getAllByText(FAILURE_VALUE)).toHaveLength(20);
		expect(within(graph).queryAllByTestId("gear-segment")).toHaveLength(0);
		expect(within(graph).getAllByTestId("rpm-grid-line")).toHaveLength(7);
		expect(within(graph).getAllByTestId("origin-line")).toHaveLength(2);
		expect(within(graph).getByTestId("redline")).toBeInTheDocument();
		expect(screen.queryByText("NaN")).not.toBeInTheDocument();
		expect(screen.queryByText("Infinity")).not.toBeInTheDocument();
		expect(screen.queryByText("0.00")).not.toBeInTheDocument();

		await user.clear(getLaunchGearRatioInput());
		await user.type(getLaunchGearRatioInput(), "6.00");
		await user.tab();
		await user.click(densitySlider);
		await user.keyboard("{ArrowRight}".repeat(100));

		expect(getLaunchGearRatioInput()).toHaveValue("6.00");
		expect(getLaunchGearRatioInput()).not.toHaveAttribute("aria-invalid");
		expectSeparatedControlValue("고단 밀집도", "100%");
		expect(screen.getByRole("row", { name: "1단 6.00 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 3.00 4,500" }),
		).toBeInTheDocument();
		expect(screen.queryByText(FAILURE_VALUE)).not.toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).getAllByTestId("gear-segment"),
		).toHaveLength(10);
	});

	it("calculates the first sequential shift as the configured drop", () => {
		const calculation = calculateRows({
			calculationMethod: "sequential",
			firstShiftDropPercent: 30,
			launchGearRatio: 6,
			topSpeedGearRatio: null,
			usedGearCount: 3,
			highGearDensityPercent: 50,
			shiftRpm: 10000,
		});

		expect(calculation.roundedRatios?.[1]).toBe(4.2);
		expect(calculation.rows[1]).toMatchObject({
			gear: "2단",
			ratio: "4.20",
			shiftAfterRpm: "7,000",
		});
	});

	it("treats out-of-range generated sequential ratios as calculation failure", () => {
		const calculation = calculateRows({
			calculationMethod: "sequential",
			firstShiftDropPercent: 50,
			launchGearRatio: 0.48,
			topSpeedGearRatio: null,
			usedGearCount: 10,
			highGearDensityPercent: 0,
			shiftRpm: 9000,
		});

		expect(calculation.roundedRatios).toBeNull();
		expect(calculation.rows).toHaveLength(10);

		for (const [index, row] of calculation.rows.entries()) {
			expect(row).toEqual({
				gear: `${index + 1}단`,
				ratio: FAILURE_VALUE,
				shiftAfterRpm: FAILURE_VALUE,
			});
		}
	});

	it("switches from interpolation relationship errors to sequential results and back", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await replaceGearRatioInputValue(user, launchGearRatioInput, "2.89");
		await user.tab();
		await replaceGearRatioInputValue(user, topSpeedGearRatioInput, "6.00");
		await user.tab();

		expect(launchGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(topSpeedGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("탑 스피드 기어비 이상을 입력하세요"),
		).toBeInTheDocument();

		await user.click(screen.getByRole("radio", { name: "순차 계산" }));

		expect(
			screen.queryByText("탑 스피드 기어비 이상을 입력하세요"),
		).not.toBeInTheDocument();
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 2.02 6,291" }),
		).toBeInTheDocument();

		await user.click(screen.getByRole("radio", { name: "보간" }));

		expect(getLaunchGearRatioInput()).toHaveAttribute("aria-invalid", "true");
		expect(getTopSpeedGearRatioInput()).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("탑 스피드 기어비 이상을 입력하세요"),
		).toBeInTheDocument();
		expect(
			screen.getByText("런치 기어비 이하를 입력하세요"),
		).toBeInTheDocument();
	});

	it("uses the current launch value after a top-speed-first relationship error switches to sequential", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await replaceGearRatioInputValue(user, topSpeedGearRatioInput, "6.00");
		await user.tab();
		await replaceGearRatioInputValue(user, launchGearRatioInput, "2.89");
		await user.tab();

		expect(launchGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(topSpeedGearRatioInput).toHaveAttribute("aria-invalid", "true");

		await user.click(screen.getByRole("radio", { name: "순차 계산" }));

		expect(
			screen.queryByText("탑 스피드 기어비 이상을 입력하세요"),
		).not.toBeInTheDocument();
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 2.02 6,291" }),
		).toBeInTheDocument();
	});

	it("ignores hidden top speed errors in sequential mode and revalidates them when switching back", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await replaceGearRatioInputValue(user, launchGearRatioInput, "2.89");
		await replaceGearRatioInputValue(user, topSpeedGearRatioInput, "0.78");
		await user.tab();

		expect(
			screen.getByRole("row", { name: "6단 0.78 7,548" }),
		).toBeInTheDocument();

		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "0.47");
		await user.tab();

		expect(topSpeedGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("0.48부터 6.00까지 입력하세요"),
		).toBeInTheDocument();

		await user.click(screen.getByRole("radio", { name: "순차 계산" }));

		expect(
			screen.queryByText("0.48부터 6.00까지 입력하세요"),
		).not.toBeInTheDocument();
		expect(screen.queryByLabelText("탑 스피드 기어비")).not.toBeInTheDocument();
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 2.02 6,291" }),
		).toBeInTheDocument();

		await user.click(screen.getByRole("radio", { name: "보간" }));

		expect(getTopSpeedGearRatioInput()).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("0.48부터 6.00까지 입력하세요"),
		).toBeInTheDocument();
	});

	it("recalculates interpolation from the visible top speed after returning from sequential", async () => {
		const user = userEvent.setup();

		render(<App />);

		await user.click(screen.getByRole("radio", { name: "순차 계산" }));
		await replaceGearRatioInputValue(user, getLaunchGearRatioInput(), "6");
		await user.tab();

		expect(screen.getByRole("row", { name: "1단 6.00 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 4.20 6,300" }),
		).toBeInTheDocument();

		await user.click(screen.getByRole("radio", { name: "보간" }));

		expect(getLaunchGearRatioInput()).toHaveValue("6.00");
		expect(getTopSpeedGearRatioInput()).toHaveValue("0.78");
		expect(
			screen.queryByRole("row", { name: "2단 4.20 6,300" }),
		).not.toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 3.41 5,115" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.78 6,816" }),
		).toBeInTheDocument();
	});

	it("keeps the sequential calculation snapshot when returning to interpolation with an invalid visible top speed", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await replaceGearRatioInputValue(user, launchGearRatioInput, "3");
		await replaceGearRatioInputValue(user, topSpeedGearRatioInput, "1");
		await user.tab();

		expect(screen.getByRole("row", { name: "1단 3.00 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 1.00 7,759" }),
		).toBeInTheDocument();

		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "asdf");
		await user.tab();
		await user.clear(launchGearRatioInput);
		await user.type(launchGearRatioInput, "2");
		await user.click(screen.getByRole("radio", { name: "순차 계산" }));

		expect(screen.getByRole("row", { name: "1단 2.00 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 1.40 6,300" }),
		).toBeInTheDocument();

		await user.click(screen.getByRole("radio", { name: "보간" }));

		expect(getTopSpeedGearRatioInput()).toHaveValue("asdf");
		expect(getTopSpeedGearRatioInput()).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByRole("row", { name: "2단 1.40 6,300" }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("row", { name: "2단 1.65 7,425" }),
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole("row", { name: "6단 1.00 8,182" }),
		).not.toBeInTheDocument();
	});

	it("recalculates interpolation from the latest visible values after fixing top speed", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await replaceGearRatioInputValue(user, launchGearRatioInput, "3");
		await replaceGearRatioInputValue(user, topSpeedGearRatioInput, "1");
		await user.tab();
		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "asdf");
		await user.tab();
		await user.clear(launchGearRatioInput);
		await user.type(launchGearRatioInput, "2");
		await user.click(screen.getByRole("radio", { name: "순차 계산" }));
		await user.click(screen.getByRole("radio", { name: "보간" }));

		const invalidTopSpeedGearRatioInput = getTopSpeedGearRatioInput();

		expect(invalidTopSpeedGearRatioInput).toHaveValue("asdf");
		expect(invalidTopSpeedGearRatioInput).toHaveAttribute(
			"aria-invalid",
			"true",
		);

		await user.clear(invalidTopSpeedGearRatioInput);
		await user.type(invalidTopSpeedGearRatioInput, "1");
		await user.tab();

		expect(getLaunchGearRatioInput()).toHaveValue("2.00");
		expect(getTopSpeedGearRatioInput()).toHaveValue("1.00");
		expect(
			screen.queryByRole("row", { name: "2단 1.40 6,300" }),
		).not.toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 1.65 7,425" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 1.00 8,182" }),
		).toBeInTheDocument();
	});

	it("preserves shared and mode-specific values across calculation mode switches", async () => {
		const user = userEvent.setup();

		render(<App />);

		await replaceGearRatioInputValue(user, getLaunchGearRatioInput(), "2.89");
		await replaceGearRatioInputValue(user, getTopSpeedGearRatioInput(), "0.78");
		await user.tab();
		await user.click(screen.getByRole("radio", { name: "3단" }));
		await user.click(screen.getByRole("radio", { name: "순차 계산" }));

		const firstShiftDropSlider = screen.getByRole("slider", {
			name: "첫 변속 낙폭",
		});

		await user.click(firstShiftDropSlider);
		await user.keyboard("{ArrowRight}".repeat(5));

		expect(screen.getByRole("radio", { name: "3단" })).toBeChecked();
		expect(getLaunchGearRatioInput()).toHaveValue("2.89");
		expectSeparatedControlValue("첫 변속 낙폭", "35%");

		await user.click(screen.getByRole("radio", { name: "보간" }));

		expect(screen.getByRole("radio", { name: "3단" })).toBeChecked();
		expect(getLaunchGearRatioInput()).toHaveValue("2.89");
		expect(getTopSpeedGearRatioInput()).toHaveValue("0.78");

		await user.click(screen.getByRole("radio", { name: "순차 계산" }));

		expect(screen.getByRole("radio", { name: "3단" })).toBeChecked();
		expect(getLaunchGearRatioInput()).toHaveValue("2.89");
		expect(screen.queryByLabelText("탑 스피드 기어비")).not.toBeInTheDocument();
		expectSeparatedControlValue("첫 변속 낙폭", "35%");
	});

	it("changes sequential spacing after second gear when high-gear density changes", async () => {
		const user = userEvent.setup();

		render(<App />);

		await user.click(screen.getByRole("radio", { name: "순차 계산" }));
		await replaceGearRatioInputValue(user, getLaunchGearRatioInput(), "6.00");
		await user.tab();

		expect(
			screen.getByRole("row", { name: "2단 4.20 6,300" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "3단 3.12 6,686" }),
		).toBeInTheDocument();

		const densitySlider = screen.getByRole("slider", { name: "고단 밀집도" });

		await user.click(densitySlider);
		await user.keyboard("{ArrowRight}".repeat(50));

		expectSeparatedControlValue("고단 밀집도", "100%");
		expect(
			screen.getByRole("row", { name: "2단 4.20 6,300" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "3단 3.27 7,007" }),
		).toBeInTheDocument();
	});

	it("formats committed ratios without selecting text after Enter", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await replaceGearRatioInputValue(user, launchGearRatioInput, "2");
		await user.tab();

		expect(launchGearRatioInput).toHaveValue("2.00");

		await replaceGearRatioInputValue(user, topSpeedGearRatioInput, "0.7");
		await user.keyboard("{Enter}");

		expect(topSpeedGearRatioInput).toHaveValue("0.70");
		expect(topSpeedGearRatioInput.selectionStart).toBe(
			topSpeedGearRatioInput.selectionEnd,
		);
		expect(screen.getByRole("row", { name: "1단 2.00 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.70 7,778" }),
		).toBeInTheDocument();
	});

	it.each([
		["empty value", "", "올바른 숫자를 입력하세요"],
		["not a number", "abc", "올바른 숫자를 입력하세요"],
		["too many decimal places", "1.234", "소수점 둘째 자리까지 입력하세요"],
		["out of range", "0.47", "0.48부터 6.00까지 입력하세요"],
	])("shows the %s error on blur commit", async (_, value, message) => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();

		await replaceGearRatioInputValue(user, launchGearRatioInput, value);
		await user.tab();

		expect(launchGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(screen.getByText(message)).toBeInTheDocument();
	});

	it("shows relationship errors on both gear ratio fields", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await replaceGearRatioInputValue(user, launchGearRatioInput, "0.78");
		await user.tab();
		await replaceGearRatioInputValue(user, topSpeedGearRatioInput, "2.89");
		await user.tab();

		expect(launchGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(topSpeedGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("탑 스피드 기어비 이상을 입력하세요"),
		).toBeInTheDocument();
		expect(
			screen.getByText("런치 기어비 이하를 입력하세요"),
		).toBeInTheDocument();
		expect(screen.getByRole("row", { name: "1단 0.78 —" })).toBeInTheDocument();
	});

	it("clears the paired relationship error when an errored field becomes individually invalid while editing", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await replaceGearRatioInputValue(user, launchGearRatioInput, "0.78");
		await user.tab();
		await replaceGearRatioInputValue(user, topSpeedGearRatioInput, "2.89");
		await user.tab();

		await user.clear(launchGearRatioInput);

		expect(launchGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(topSpeedGearRatioInput).not.toHaveAttribute("aria-invalid");
		expect(screen.getByText("올바른 숫자를 입력하세요")).toBeInTheDocument();
		expect(
			screen.queryByText("탑 스피드 기어비 이상을 입력하세요"),
		).not.toBeInTheDocument();
		expect(
			screen.queryByText("런치 기어비 이하를 입력하세요"),
		).not.toBeInTheDocument();
	});

	it("preserves the last valid output after an invalid gear ratio commit", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await replaceGearRatioInputValue(user, launchGearRatioInput, "2.89");
		await replaceGearRatioInputValue(user, topSpeedGearRatioInput, "0.78");
		await user.tab();

		expect(
			screen.getByRole("row", { name: "6단 0.78 7,548" }),
		).toBeInTheDocument();

		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "0.47");
		await user.tab();

		expect(
			screen.getByText("0.48부터 6.00까지 입력하세요"),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.78 7,548" }),
		).toBeInTheDocument();
	});

	it("freezes calculated output while a committed gear ratio error is unresolved", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await replaceGearRatioInputValue(user, launchGearRatioInput, "2.89");
		await replaceGearRatioInputValue(user, topSpeedGearRatioInput, "0.78");
		await user.tab();

		const frozenRedlineY = getGraphRedlineY();

		expect(
			screen.getByRole("row", { name: "6단 0.78 7,548" }),
		).toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).getAllByTestId("gear-segment"),
		).toHaveLength(6);

		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "0.47");
		await user.tab();

		const densitySlider = screen.getByRole("slider", { name: "고단 밀집도" });
		const rpmSlider = screen.getByRole("slider", { name: "변속 RPM" });

		await user.click(screen.getByRole("radio", { name: "3단" }));
		await user.click(densitySlider);
		await user.keyboard("{ArrowRight}".repeat(10));
		await user.click(rpmSlider);
		await user.keyboard("{ArrowRight}".repeat(60));

		expect(topSpeedGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("0.48부터 6.00까지 입력하세요"),
		).toBeInTheDocument();
		expect(screen.getByRole("radio", { name: "3단" })).toBeChecked();
		expectSeparatedControlValue("고단 밀집도", "60%");
		expectSeparatedControlValue("변속 RPM", "15,000");
		expect(screen.getAllByRole("row")).toHaveLength(7);
		expect(
			screen.getByRole("row", { name: "6단 0.78 7,548" }),
		).toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).getAllByTestId("gear-segment"),
		).toHaveLength(6);
		expect(getGraphRedlineY()).toBeCloseTo(frozenRedlineY);
		expect(within(getGearRatioGraph()).getByText("5")).toBeInTheDocument();
		expect(within(getGearRatioGraph()).getByText("10")).toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).queryByText("8"),
		).not.toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).queryByText("16"),
		).not.toBeInTheDocument();

		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "0.70");

		expect(screen.getAllByRole("row")).toHaveLength(7);
		expect(
			screen.getByRole("row", { name: "6단 0.78 7,548" }),
		).toBeInTheDocument();
		expect(getGraphRedlineY()).toBeCloseTo(frozenRedlineY);

		await user.tab();

		expect(topSpeedGearRatioInput).not.toHaveAttribute("aria-invalid");
		expect(screen.getAllByRole("row")).toHaveLength(4);
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 1.32 6,851" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "3단 0.70 7,955" }),
		).toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).getAllByTestId("gear-segment"),
		).toHaveLength(3);
		expect(within(getGearRatioGraph()).getByText("8")).toBeInTheDocument();
		expect(within(getGearRatioGraph()).getByText("16")).toBeInTheDocument();
	});

	it("recalculates from both latest visible gear ratios after recovering from a committed error", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await replaceGearRatioInputValue(user, launchGearRatioInput, "2.89");
		await replaceGearRatioInputValue(user, topSpeedGearRatioInput, "0.78");
		await user.tab();

		expect(
			screen.getByRole("row", { name: "6단 0.78 7,548" }),
		).toBeInTheDocument();

		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "0.47");
		await user.tab();

		expect(topSpeedGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByRole("row", { name: "6단 0.78 7,548" }),
		).toBeInTheDocument();

		await user.clear(launchGearRatioInput);
		await user.type(launchGearRatioInput, "3.50");
		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "0.70");
		await user.tab();

		expect(launchGearRatioInput).not.toHaveAttribute("aria-invalid");
		expect(topSpeedGearRatioInput).not.toHaveAttribute("aria-invalid");
		expect(screen.getByRole("row", { name: "1단 3.50 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 2.24 5,760" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.70 7,241" }),
		).toBeInTheDocument();
	});

	it("updates the row count when the gear count changes", async () => {
		const user = userEvent.setup();

		render(<App />);

		await replaceGearRatioInputValue(user, getLaunchGearRatioInput(), "2.89");
		await replaceGearRatioInputValue(user, getTopSpeedGearRatioInput(), "0.78");

		await user.click(screen.getByRole("radio", { name: "3단" }));

		expect(screen.getByRole("radio", { name: "3단" })).toBeChecked();
		expect(screen.getAllByRole("row")).toHaveLength(4);
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 1.42 4,422" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "3단 0.78 4,944" }),
		).toBeInTheDocument();
	});

	it("updates reflected RPM values from default ratios", async () => {
		const user = userEvent.setup();

		render(<App />);

		const rpmSlider = screen.getByRole("slider", { name: "변속 RPM" });

		expect(screen.getAllByRole("row")).toHaveLength(7);
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();

		await user.click(rpmSlider);
		await user.keyboard("{ArrowRight}".repeat(10));

		expectSeparatedControlValue("변속 RPM", "10,000");
		expect(
			screen.getByRole("row", { name: "2단 2.01 6,955" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.78 8,387" }),
		).toBeInTheDocument();
	});
});
