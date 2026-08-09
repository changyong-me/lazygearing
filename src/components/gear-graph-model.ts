import type { CalculatorResult } from "@/domain/gearing";

const PLOT_WIDTH = 800;
const PLOT_HEIGHT = 480;
const MARGIN = {
	top: 12,
	right: 12,
	bottom: 12,
	left: 64,
};

const PLOT_LEFT = MARGIN.left;
const PLOT_TOP = MARGIN.top;
const PLOT_RIGHT = MARGIN.left + PLOT_WIDTH;
const PLOT_BOTTOM = MARGIN.top + PLOT_HEIGHT;
const CANVAS_WIDTH = MARGIN.left + PLOT_WIDTH + MARGIN.right;
const CANVAS_HEIGHT = MARGIN.top + PLOT_HEIGHT + MARGIN.bottom;

const RPM_GRID_LINE_COUNT = 8;
const RPM_SCALE_INTERVAL = 1000;
const REDLINE_MAX_SCALE_RATIO = 7.5 / 8;

/** Kept for App.test.tsx, which asserts geometry against these values. */
export const graphDimensions = {
	CANVAS_HEIGHT,
	CANVAS_WIDTH,
	PLOT_BOTTOM,
	PLOT_HEIGHT,
	PLOT_LEFT,
	PLOT_RIGHT,
	PLOT_TOP,
	PLOT_WIDTH,
	RPM_GRID_LINE_COUNT,
};

export type GraphSegment = {
	gear: number;
	x1: number;
	y1: number;
	x2: number;
	y2: number;
};

export type GraphModel = {
	viewBox: string;
	canvasWidth: number;
	canvasHeight: number;
	plot: { left: number; right: number; top: number; bottom: number };
	yAxisLabels: { y: number; text: string }[];
	gridLineYs: number[];
	redlineY: number;
	segments: GraphSegment[];
};

function calculateMaxRpm(shiftRpm: number) {
	return (
		Math.ceil(shiftRpm / REDLINE_MAX_SCALE_RATIO / RPM_SCALE_INTERVAL) *
		RPM_SCALE_INTERVAL
	);
}

function getGraphY(rpm: number, maxRpm: number) {
	return PLOT_BOTTOM - (rpm / maxRpm) * PLOT_HEIGHT;
}

function getGraphX(ratio: number, finalRatio: number) {
	return PLOT_LEFT + PLOT_WIDTH * (finalRatio / ratio);
}

function formatRpmScaleLabel(rpm: number) {
	return String(Math.floor(rpm / RPM_SCALE_INTERVAL));
}

function buildGridLineYs(maxRpm: number) {
	const gridInterval = maxRpm / RPM_GRID_LINE_COUNT;

	return Array.from({ length: RPM_GRID_LINE_COUNT - 1 }, (_, index) =>
		getGraphY(gridInterval * (index + 1), maxRpm),
	);
}

function buildYAxisLabels(maxRpm: number) {
	const rpms = [0, maxRpm / 2, maxRpm];

	return rpms.map((rpm) => ({
		y: getGraphY(rpm, maxRpm),
		text: formatRpmScaleLabel(rpm),
	}));
}

function buildSegments(
	result: CalculatorResult,
	maxRpm: number,
): GraphSegment[] {
	const finalRatio =
		result.ratios[result.ratios.length - 1] ?? result.inputs.topSpeedRatio;

	return result.ratios.map((ratio, index) => {
		const x2 = getGraphX(ratio, finalRatio);

		if (index === 0) {
			return {
				gear: index + 1,
				x1: PLOT_LEFT,
				y1: PLOT_BOTTOM,
				x2,
				y2: getGraphY(result.inputs.shiftRpm, maxRpm),
			};
		}

		const previousRatio = result.ratios[index - 1] ?? ratio;

		return {
			gear: index + 1,
			x1: getGraphX(previousRatio, finalRatio),
			y1: getGraphY(
				result.postShiftRpms[index] ?? result.inputs.shiftRpm,
				maxRpm,
			),
			x2,
			y2: getGraphY(result.inputs.shiftRpm, maxRpm),
		};
	});
}

export function buildGraphModel(result: CalculatorResult): GraphModel {
	const maxRpm = calculateMaxRpm(result.inputs.shiftRpm);

	return {
		viewBox: `0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`,
		canvasWidth: CANVAS_WIDTH,
		canvasHeight: CANVAS_HEIGHT,
		plot: {
			left: PLOT_LEFT,
			right: PLOT_RIGHT,
			top: PLOT_TOP,
			bottom: PLOT_BOTTOM,
		},
		yAxisLabels: buildYAxisLabels(maxRpm),
		gridLineYs: buildGridLineYs(maxRpm),
		redlineY: getGraphY(result.inputs.shiftRpm, maxRpm),
		segments: buildSegments(result, maxRpm),
	};
}
