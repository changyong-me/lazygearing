import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import App from "./App";

describe("App", () => {
	it("renders the scaffold placeholder without calculator behavior", async () => {
		const user = userEvent.setup();

		render(<App />);

		expect(
			screen.getByRole("heading", { name: "LazyGearing" }),
		).toBeInTheDocument();

		const setupButton = screen.getByRole("button", {
			name: "Calculator setup pending",
		});

		expect(setupButton).toBeDisabled();

		await user.tab();

		expect(setupButton).not.toHaveFocus();
	});
});
