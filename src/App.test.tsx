import { render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { graphDimensions } from "@/components/gear-graph-model";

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

function getMemoInput() {
	return screen.getByRole("textbox", { name: "메모" }) as HTMLTextAreaElement;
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
			screen.getByRole("row", { name: "6단 0.78 7,714" }),
		).toBeInTheDocument();
	});

	it("renders interpolation-only controls in the legacy input order", async () => {
		render(<App />);

		const orderedLabels = [
			"런치 기어비",
			"탑 스피드 기어비",
			"사용 기어 수",
			"고단 밀집도",
			"변속 RPM",
		].map((label) => screen.getByText(label));

		for (const [index, label] of orderedLabels.entries()) {
			const nextLabel = orderedLabels[index + 1];

			if (!nextLabel) {
				break;
			}

			expect(
				label.compareDocumentPosition(nextLabel) &
					Node.DOCUMENT_POSITION_FOLLOWING,
			).toBeTruthy();
		}

		expect(await screen.findAllByRole("slider")).toHaveLength(2);
		expect(screen.getByRole("slider", { name: "변속 RPM" })).toHaveAttribute(
			"min",
			"2000",
		);
		expect(screen.getByRole("slider", { name: "변속 RPM" })).toHaveAttribute(
			"max",
			"16000",
		);
		expect(
			within(screen.getByRole("group", { name: "사용 기어 수" })).getAllByRole(
				"button",
			),
		).toHaveLength(8);
	});

	it("keeps memo text separate from graph and table calculations", async () => {
		const user = userEvent.setup();

		render(<App />);

		const memoInput = getMemoInput();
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

		await user.type(memoInput, "메모 테스트");

		expect(memoInput).toHaveValue("메모 테스트");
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
		const rpmSlider = await screen.findByRole("slider", { name: "변속 RPM" });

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

		const rpmSlider = await screen.findByRole("slider", { name: "변속 RPM" });

		await user.click(rpmSlider);
		await user.keyboard("{ArrowRight}".repeat(70));

		const graph = getGearRatioGraph();

		expectSeparatedControlValue("변속 RPM", "16,000");
		expect(within(graph).getByText("0")).toBeInTheDocument();
		expect(within(graph).getByText("9")).toBeInTheDocument();
		expect(within(graph).getByText("18")).toBeInTheDocument();
	});

	it("updates controls from the initial default calculation", async () => {
		const user = userEvent.setup();

		render(<App />);

		const initialRedlineY = getGraphRedlineY();
		const densitySlider = await screen.findByRole("slider", {
			name: "고단 밀집도",
		});
		const rpmSlider = await screen.findByRole("slider", { name: "변속 RPM" });

		await user.click(screen.getByRole("button", { name: "3단" }));
		await user.click(densitySlider);
		await user.keyboard("{ArrowRight}".repeat(10));
		await user.click(rpmSlider);
		await user.keyboard("{ArrowRight}".repeat(10));

		expect(screen.getByRole("button", { name: "3단" })).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		expectSeparatedControlValue("고단 밀집도", "60%");
		expectSeparatedControlValue("변속 RPM", "10,000");
		expect(screen.getAllByRole("row")).toHaveLength(4);
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 1.19 4,118" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "3단 0.78 6,555" }),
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
			plotBottom - ((9000 * 1.88) / 2.89 / 10000) * plotHeight,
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
		expect(screen.getByRole("button", { name: "6단" })).toHaveAttribute(
			"aria-pressed",
			"true",
		);

		expect(screen.getAllByRole("row")).toHaveLength(7);

		const expectedRows = [
			["1단", "2.89", "—"],
			["2단", "1.88", "5,855"],
			["3단", "1.39", "6,654"],
			["4단", "1.10", "7,122"],
			["5단", "0.91", "7,445"],
			["6단", "0.78", "7,714"],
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
			screen.getByRole("row", { name: "6단 0.70 7,875" }),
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
			screen.getByRole("row", { name: "6단 0.78 7,714" }),
		).toBeInTheDocument();

		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "0.47");
		await user.tab();

		expect(
			screen.getByText("0.48부터 6.00까지 입력하세요"),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.78 7,714" }),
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
			screen.getByRole("row", { name: "6단 0.78 7,714" }),
		).toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).getAllByTestId("gear-segment"),
		).toHaveLength(6);

		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "0.47");
		await user.tab();

		const densitySlider = await screen.findByRole("slider", {
			name: "고단 밀집도",
		});
		const rpmSlider = await screen.findByRole("slider", { name: "변속 RPM" });

		await user.click(screen.getByRole("button", { name: "3단" }));
		await user.click(densitySlider);
		await user.keyboard("{ArrowRight}".repeat(10));
		await user.click(rpmSlider);
		await user.keyboard("{ArrowRight}".repeat(70));

		expect(topSpeedGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("0.48부터 6.00까지 입력하세요"),
		).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "3단" })).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		expectSeparatedControlValue("고단 밀집도", "60%");
		expectSeparatedControlValue("변속 RPM", "16,000");
		expect(screen.getAllByRole("row")).toHaveLength(7);
		expect(
			screen.getByRole("row", { name: "6단 0.78 7,714" }),
		).toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).getAllByTestId("gear-segment"),
		).toHaveLength(6);
		expect(getGraphRedlineY()).toBeCloseTo(frozenRedlineY);
		expect(within(getGearRatioGraph()).getByText("5")).toBeInTheDocument();
		expect(within(getGearRatioGraph()).getByText("10")).toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).queryByText("9"),
		).not.toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).queryByText("18"),
		).not.toBeInTheDocument();

		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "0.70");

		expect(screen.getAllByRole("row")).toHaveLength(7);
		expect(
			screen.getByRole("row", { name: "6단 0.78 7,714" }),
		).toBeInTheDocument();
		expect(getGraphRedlineY()).toBeCloseTo(frozenRedlineY);

		await user.tab();

		expect(topSpeedGearRatioInput).not.toHaveAttribute("aria-invalid");
		expect(screen.getAllByRole("row")).toHaveLength(4);
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 1.08 5,979" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "3단 0.70 10,370" }),
		).toBeInTheDocument();
		expect(
			within(getGearRatioGraph()).getAllByTestId("gear-segment"),
		).toHaveLength(3);
		expect(within(getGearRatioGraph()).getByText("9")).toBeInTheDocument();
		expect(within(getGearRatioGraph()).getByText("18")).toBeInTheDocument();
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
			screen.getByRole("row", { name: "6단 0.78 7,714" }),
		).toBeInTheDocument();

		await user.clear(topSpeedGearRatioInput);
		await user.type(topSpeedGearRatioInput, "0.47");
		await user.tab();

		expect(topSpeedGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByRole("row", { name: "6단 0.78 7,714" }),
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
			screen.getByRole("row", { name: "2단 1.94 4,989" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.70 7,590" }),
		).toBeInTheDocument();
	});

	it("updates the row count when the gear count changes", async () => {
		const user = userEvent.setup();

		render(<App />);

		await replaceGearRatioInputValue(user, getLaunchGearRatioInput(), "2.89");
		await replaceGearRatioInputValue(user, getTopSpeedGearRatioInput(), "0.78");

		await user.click(screen.getByRole("button", { name: "3단" }));

		expect(screen.getByRole("button", { name: "3단" })).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		expect(screen.getAllByRole("row")).toHaveLength(4);
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 1.23 3,830" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "3단 0.78 5,707" }),
		).toBeInTheDocument();
	});

	it("updates reflected RPM values from default ratios", async () => {
		const user = userEvent.setup();

		render(<App />);

		const rpmSlider = await screen.findByRole("slider", { name: "변속 RPM" });

		expect(screen.getAllByRole("row")).toHaveLength(7);
		expect(screen.getByRole("row", { name: "1단 2.89 —" })).toBeInTheDocument();

		await user.click(rpmSlider);
		await user.keyboard("{ArrowRight}".repeat(10));

		expectSeparatedControlValue("변속 RPM", "10,000");
		expect(
			screen.getByRole("row", { name: "2단 1.88 6,505" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.78 8,571" }),
		).toBeInTheDocument();
	});
});
