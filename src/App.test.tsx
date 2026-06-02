import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import App from "./App";

function getFirstGearRatioInput() {
	return screen.getByLabelText("1단 기어비") as HTMLInputElement;
}

function getLastGearRatioInput() {
	return screen.getByLabelText("마지막 단 기어비") as HTMLInputElement;
}

describe("App", () => {
	it("calculates the default six-speed table after committing valid gear ratios", async () => {
		const user = userEvent.setup();

		render(<App />);

		expect(
			screen.getByRole("heading", { name: "LazyGearing" }),
		).toBeInTheDocument();

		await user.type(screen.getByLabelText("1단 기어비"), "2.89");
		await user.type(screen.getByLabelText("마지막 단 기어비"), "0.78");

		expect(
			screen.queryByRole("row", { name: "1단 2.89 —" }),
		).not.toBeInTheDocument();

		await user.tab();

		expect(screen.getByText("균일도 50%")).toBeInTheDocument();
		expect(screen.getByText("변속 RPM 9,000")).toBeInTheDocument();
		expect(screen.getByRole("combobox", { name: "기어 수" })).toHaveTextContent(
			"6단",
		);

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

	it("formats committed ratios and selects the full input contents after Enter", async () => {
		const user = userEvent.setup();

		render(<App />);

		const firstGearRatioInput = getFirstGearRatioInput();
		const lastGearRatioInput = getLastGearRatioInput();

		await user.type(firstGearRatioInput, "2");
		await user.tab();

		expect(firstGearRatioInput).toHaveValue("2.00");

		await user.type(lastGearRatioInput, "0.7");
		await user.keyboard("{Enter}");

		expect(lastGearRatioInput).toHaveValue("0.70");
		expect(lastGearRatioInput.selectionStart).toBe(0);
		expect(lastGearRatioInput.selectionEnd).toBe("0.70".length);
		expect(screen.getByRole("row", { name: "1단 2.00 —" })).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.70 8,077" }),
		).toBeInTheDocument();
	});

	it.each([
		["empty value", " ", "값을 입력하세요"],
		["not a number", "abc", "숫자를 입력하세요"],
		["too many decimal places", "1.234", "소수점 둘째 자리까지 입력하세요"],
		["out of range", "0.47", "0.48부터 6.00까지 입력하세요"],
	])("shows the %s error on blur commit", async (_, value, message) => {
		const user = userEvent.setup();

		render(<App />);

		const firstGearRatioInput = getFirstGearRatioInput();

		await user.type(firstGearRatioInput, value);
		await user.tab();

		expect(firstGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(screen.getByText(message)).toBeInTheDocument();
	});

	it("shows relationship errors on both gear ratio fields", async () => {
		const user = userEvent.setup();

		render(<App />);

		const firstGearRatioInput = getFirstGearRatioInput();
		const lastGearRatioInput = getLastGearRatioInput();

		await user.type(firstGearRatioInput, "0.78");
		await user.tab();
		await user.type(lastGearRatioInput, "2.89");
		await user.tab();

		expect(firstGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(lastGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(
			screen.getByText("마지막 단 기어비 이상으로 입력하세요"),
		).toBeInTheDocument();
		expect(
			screen.getByText("1단 기어비 이하로 입력하세요"),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("row", { name: "1단 0.78 —" }),
		).not.toBeInTheDocument();
	});

	it("clears the paired relationship error when an errored field becomes individually invalid while editing", async () => {
		const user = userEvent.setup();

		render(<App />);

		const firstGearRatioInput = getFirstGearRatioInput();
		const lastGearRatioInput = getLastGearRatioInput();

		await user.type(firstGearRatioInput, "0.78");
		await user.tab();
		await user.type(lastGearRatioInput, "2.89");
		await user.tab();

		await user.clear(firstGearRatioInput);

		expect(firstGearRatioInput).toHaveAttribute("aria-invalid", "true");
		expect(lastGearRatioInput).not.toHaveAttribute("aria-invalid");
		expect(screen.getByText("값을 입력하세요")).toBeInTheDocument();
		expect(
			screen.queryByText("마지막 단 기어비 이상으로 입력하세요"),
		).not.toBeInTheDocument();
		expect(
			screen.queryByText("1단 기어비 이하로 입력하세요"),
		).not.toBeInTheDocument();
	});

	it("preserves the last valid output after an invalid gear ratio commit", async () => {
		const user = userEvent.setup();

		render(<App />);

		const firstGearRatioInput = getFirstGearRatioInput();
		const lastGearRatioInput = getLastGearRatioInput();

		await user.type(firstGearRatioInput, "2.89");
		await user.type(lastGearRatioInput, "0.78");
		await user.tab();

		expect(
			screen.getByRole("row", { name: "6단 0.78 7,888" }),
		).toBeInTheDocument();

		await user.clear(lastGearRatioInput);
		await user.type(lastGearRatioInput, "0.47");
		await user.tab();

		expect(
			screen.getByText("0.48부터 6.00까지 입력하세요"),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.78 7,888" }),
		).toBeInTheDocument();
	});

	it("updates the row count when the gear count changes", async () => {
		const user = userEvent.setup();

		render(<App />);

		await user.type(screen.getByLabelText("1단 기어비"), "2.89");
		await user.type(screen.getByLabelText("마지막 단 기어비"), "0.78");

		const gearCountSelect = screen.getByRole("combobox", { name: "기어 수" });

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

		await user.type(screen.getByLabelText("1단 기어비"), "2.89");
		await user.type(screen.getByLabelText("마지막 단 기어비"), "0.78");

		await user.click(rpmSlider);
		await user.keyboard("{ArrowRight}".repeat(10));

		expect(screen.getByText("변속 RPM 10,000")).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "2단 1.88 6,505" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("row", { name: "6단 0.78 8,764" }),
		).toBeInTheDocument();
	});
});
