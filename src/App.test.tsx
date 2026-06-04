import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import App from "./App";

function getLaunchGearRatioInput() {
	return screen.getByLabelText("런치 기어비") as HTMLInputElement;
}

function getTopSpeedGearRatioInput() {
	return screen.getByLabelText("탑 스피드 기어비") as HTMLInputElement;
}

function getGearRatioGraph() {
	return screen.getByRole("img", { name: "기어비 그래프" });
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
	it("renders the empty gear ratio graph with RPM scale elements", () => {
		render(<App />);

		const graph = getGearRatioGraph();

		expect(within(graph).getByText("RPM (x1000)")).toBeInTheDocument();
		expect(within(graph).getByText("0")).toBeInTheDocument();
		expect(within(graph).getByText("5")).toBeInTheDocument();
		expect(within(graph).getByText("10")).toBeInTheDocument();
		expect(within(graph).getByTestId("plot-box")).toBeInTheDocument();
		expect(within(graph).getAllByTestId("origin-line")).toHaveLength(2);
		expect(within(graph).getAllByTestId("rpm-grid-line")).toHaveLength(8);
		expect(within(graph).getByTestId("redline")).toBeInTheDocument();
		expect(within(graph).queryAllByTestId("gear-segment")).toHaveLength(0);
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
		expect(updatedY).toBeCloseTo(46.91);
		expect(updatedRedline).toHaveAttribute("stroke-width", "2");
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

	it("updates safe controls in the initial empty state without calculating ratios", async () => {
		const user = userEvent.setup();

		render(<App />);

		const initialRedlineY = getGraphRedlineY();
		const gearCountSelect = screen.getByRole("combobox", {
			name: "사용 기어 수",
		});
		const densitySlider = screen.getByRole("slider", { name: "고단 밀집도" });
		const rpmSlider = screen.getByRole("slider", { name: "변속 RPM" });

		await user.click(gearCountSelect);
		await user.click(screen.getByRole("option", { name: "3단" }));
		await user.click(densitySlider);
		await user.keyboard("{ArrowRight}".repeat(10));
		await user.click(rpmSlider);
		await user.keyboard("{ArrowRight}".repeat(10));

		expect(gearCountSelect).toHaveTextContent("3단");
		expectSeparatedControlValue("고단 밀집도", "60%");
		expectSeparatedControlValue("변속 RPM", "10,000");
		expect(screen.getAllByRole("row")).toHaveLength(4);
		expect(screen.getByRole("row", { name: "1단 — —" })).toBeInTheDocument();
		expect(screen.getByRole("row", { name: "2단 — —" })).toBeInTheDocument();
		expect(screen.getByRole("row", { name: "3단 — —" })).toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).queryAllByTestId("gear-segment"),
		).toHaveLength(0);
		expect(getGraphRedlineY()).toBeLessThan(initialRedlineY);
	});

	it("renders graph gear segments from committed rounded gear ratios", async () => {
		const user = userEvent.setup();

		render(<App />);

		await user.type(screen.getByLabelText("런치 기어비"), "2.89");
		await user.type(screen.getByLabelText("탑 스피드 기어비"), "0.78");
		await user.tab();

		const graph = getGearRatioGraph();
		const plotBox = within(graph).getByTestId("plot-box");
		const redline = within(graph).getByTestId("redline");
		const segments = within(graph).getAllByTestId("gear-segment");
		const plotLeft = getNumberAttribute(plotBox, "x");
		const plotBottom =
			getNumberAttribute(plotBox, "y") + getNumberAttribute(plotBox, "height");
		const plotWidth = getNumberAttribute(plotBox, "width");
		const plotHeight = getNumberAttribute(plotBox, "height");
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
			plotBottom - ((9000 * 1.88) / 2.89 / 10000) * plotHeight,
		);
		expect(getNumberAttribute(finalSegment, "x2")).toBeCloseTo(
			plotLeft + plotWidth,
		);
		expect(getNumberAttribute(finalSegment, "y2")).toBeCloseTo(redlineY);
	});

	it("calculates the default six-speed table after committing valid gear ratios", async () => {
		const user = userEvent.setup();

		render(<App />);

		expect(
			screen.getByRole("heading", { name: "LazyGearing" }),
		).toBeInTheDocument();

		await user.type(screen.getByLabelText("런치 기어비"), "2.89");
		await user.type(screen.getByLabelText("탑 스피드 기어비"), "0.78");

		expect(
			screen.queryByRole("row", { name: "1단 2.89 —" }),
		).not.toBeInTheDocument();

		await user.tab();

		expectSeparatedControlValue("고단 밀집도", "50%");
		expectSeparatedControlValue("변속 RPM", "9,000");
		expect(
			screen.getByRole("combobox", { name: "사용 기어 수" }),
		).toHaveTextContent("6단");

		expect(screen.getAllByRole("row")).toHaveLength(7);

		const expectedRows = [
			["1단", "2.89", "—"],
			["2단", "1.88", "5,855"],
			["3단", "1.36", "6,511"],
			["4단", "1.07", "7,081"],
			["5단", "0.89", "7,486"],
			["6단", "0.78", "7,888"],
		];

		for (const row of expectedRows) {
			expect(
				screen.getByRole("row", {
					name: row.join(" "),
				}),
			).toBeInTheDocument();
		}
	});

	it("formats committed ratios without selecting text after Enter", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await user.type(launchGearRatioInput, "2");
		await user.tab();

		expect(launchGearRatioInput).toHaveValue("2.00");

		await user.type(topSpeedGearRatioInput, "0.7");
		await user.keyboard("{Enter}");

		expect(topSpeedGearRatioInput).toHaveValue("0.70");
		expect(topSpeedGearRatioInput.selectionStart).toBe(
			topSpeedGearRatioInput.selectionEnd,
		);
		expect(screen.getByRole("row", { name: "1단 2.00 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.70 8,077" }),
		).toBeInTheDocument();
	});

	it.each([
		["empty value", " ", "올바른 숫자를 입력하세요"],
		["not a number", "abc", "올바른 숫자를 입력하세요"],
		["too many decimal places", "1.234", "소수점 둘째 자리까지 입력하세요"],
		["out of range", "0.47", "0.48부터 6.00까지 입력하세요"],
	])("shows the %s error on blur commit", async (_, value, message) => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();

		await user.type(launchGearRatioInput, value);
		await user.tab();

		expect(launchGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(screen.getByText(message)).toBeInTheDocument();
	});

	it("shows relationship errors on both gear ratio fields", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await user.type(launchGearRatioInput, "0.78");
		await user.tab();
		await user.type(topSpeedGearRatioInput, "2.89");
		await user.tab();

		expect(launchGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(topSpeedGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("탑 스피드 기어비 이상을 입력하세요"),
		).toBeInTheDocument();
		expect(
			screen.getByText("런치 기어비 이하를 입력하세요"),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("row", { name: "1단 0.78 —" }),
		).not.toBeInTheDocument();
	});

	it("clears the paired relationship error when an errored field becomes individually invalid while editing", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await user.type(launchGearRatioInput, "0.78");
		await user.tab();
		await user.type(topSpeedGearRatioInput, "2.89");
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

		await user.type(launchGearRatioInput, "2.89");
		await user.type(topSpeedGearRatioInput, "0.78");
		await user.tab();

		expect(
			screen.getByRole("row", { name: "6단 0.78 7,888" }),
		).toBeInTheDocument();

		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "0.47");
		await user.tab();

		expect(
			screen.getByText("0.48부터 6.00까지 입력하세요"),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.78 7,888" }),
		).toBeInTheDocument();
	});

	it("freezes calculated output while a committed gear ratio error is unresolved", async () => {
		const user = userEvent.setup();

		render(<App />);

		const launchGearRatioInput = getLaunchGearRatioInput();
		const topSpeedGearRatioInput = getTopSpeedGearRatioInput();

		await user.type(launchGearRatioInput, "2.89");
		await user.type(topSpeedGearRatioInput, "0.78");
		await user.tab();

		const frozenRedlineY = getGraphRedlineY();

		expect(
			screen.getByRole("row", { name: "6단 0.78 7,888" }),
		).toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).getAllByTestId("gear-segment"),
		).toHaveLength(6);

		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "0.47");
		await user.tab();

		const gearCountSelect = screen.getByRole("combobox", {
			name: "사용 기어 수",
		});
		const densitySlider = screen.getByRole("slider", { name: "고단 밀집도" });
		const rpmSlider = screen.getByRole("slider", { name: "변속 RPM" });

		await user.click(gearCountSelect);
		await user.click(screen.getByRole("option", { name: "3단" }));
		await user.click(densitySlider);
		await user.keyboard("{ArrowRight}".repeat(10));
		await user.click(rpmSlider);
		await user.keyboard("{ArrowRight}".repeat(60));

		expect(topSpeedGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("0.48부터 6.00까지 입력하세요"),
		).toBeInTheDocument();
		expect(gearCountSelect).toHaveTextContent("3단");
		expectSeparatedControlValue("고단 밀집도", "60%");
		expectSeparatedControlValue("변속 RPM", "15,000");
		expect(screen.getAllByRole("row")).toHaveLength(7);
		expect(
			screen.getByRole("row", { name: "6단 0.78 7,888" }),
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
			screen.getByRole("row", { name: "6단 0.78 7,888" }),
		).toBeInTheDocument();
		expect(getGraphRedlineY()).toBeCloseTo(frozenRedlineY);

		await user.tab();

		expect(topSpeedGearRatioInput).not.toHaveAttribute("aria-invalid");
		expect(screen.getAllByRole("row")).toHaveLength(4);
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 1.26 6,540" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "3단 0.70 8,333" }),
		).toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).getAllByTestId("gear-segment"),
		).toHaveLength(3);
		expect(within(getGearRatioGraph()).getByText("8")).toBeInTheDocument();
		expect(within(getGearRatioGraph()).getByText("16")).toBeInTheDocument();
	});

	it("updates the row count when the gear count changes", async () => {
		const user = userEvent.setup();

		render(<App />);

		await user.type(screen.getByLabelText("런치 기어비"), "2.89");
		await user.type(screen.getByLabelText("탑 스피드 기어비"), "0.78");

		const gearCountSelect = screen.getByRole("combobox", {
			name: "사용 기어 수",
		});

		await user.click(gearCountSelect);
		await user.click(screen.getByRole("option", { name: "3단" }));

		expect(gearCountSelect).toHaveTextContent("3단");
		expect(screen.getAllByRole("row")).toHaveLength(4);
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 1.37 4,266" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "3단 0.78 5,124" }),
		).toBeInTheDocument();
	});

	it("updates reflected RPM values and keeps placeholders without valid ratios", async () => {
		const user = userEvent.setup();

		render(<App />);

		const rpmSlider = screen.getByRole("slider", { name: "변속 RPM" });

		expect(screen.getAllByRole("row")).toHaveLength(7);
		expect(screen.getAllByText("—")).toHaveLength(12);

		await user.type(screen.getByLabelText("런치 기어비"), "2.89");
		await user.type(screen.getByLabelText("탑 스피드 기어비"), "0.78");

		await user.click(rpmSlider);
		await user.keyboard("{ArrowRight}".repeat(10));

		expectSeparatedControlValue("변속 RPM", "10,000");
		expect(
			screen.getByRole("row", { name: "2단 1.88 6,505" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.78 8,764" }),
		).toBeInTheDocument();
	});
});
