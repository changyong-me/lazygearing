import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

class ResizeObserver {
	private readonly callback: ResizeObserverCallback;

	constructor(callback: ResizeObserverCallback) {
		this.callback = callback;
	}

	observe(target: Element) {
		// Base UI waits for an initial measurement before revealing slider thumbs.
		this.callback(
			[{ target } as ResizeObserverEntry],
			this as unknown as globalThis.ResizeObserver,
		);
	}

	unobserve() {}
	disconnect() {}
}

globalThis.ResizeObserver = ResizeObserver;

// jsdom has no layout, so rects are all zeros; Base UI's edge-aligned slider
// needs finite measurements to position (and reveal) its thumbs.
HTMLElement.prototype.getBoundingClientRect = () =>
	({
		x: 0,
		y: 0,
		top: 0,
		left: 0,
		right: 100,
		bottom: 20,
		width: 100,
		height: 20,
		toJSON: () => ({}),
	}) as DOMRect;

if (!HTMLElement.prototype.hasPointerCapture) {
	HTMLElement.prototype.hasPointerCapture = () => false;
}

if (!HTMLElement.prototype.setPointerCapture) {
	HTMLElement.prototype.setPointerCapture = () => {};
}

if (!HTMLElement.prototype.releasePointerCapture) {
	HTMLElement.prototype.releasePointerCapture = () => {};
}

if (!HTMLElement.prototype.scrollIntoView) {
	HTMLElement.prototype.scrollIntoView = () => {};
}

afterEach(() => {
	cleanup();
});
