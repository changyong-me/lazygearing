import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import App from "./App";

describe("App", () => {
	it("calculates the default six-speed table after committing valid gear ratios", async () => {
		const user = userEvent.setup();

		render(<App />);

		expect(
			screen.getByRole("heading", { name: "LazyGearing" }),
		).toBeInTheDocument();

		await user.type(screen.getByLabelText("1단 기어비"), "2.89");
		await user.type(screen.getByLabelText("마지막 단 기어비"), "0.78");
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
