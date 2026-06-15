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
const REDLINE_MAX_SCALE_RATIO =
	(RPM_GRID_LINE_COUNT - 0.5) / RPM_GRID_LINE_COUNT;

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

export type GearSegment = {
	gear: number;
	x1: number;
	x2: number;
	y1: number;
	y2: number;
};

export function calculateMaxRpm(shiftRpm: number) {
	return (
		Math.ceil(shiftRpm / REDLINE_MAX_SCALE_RATIO / RPM_SCALE_INTERVAL) *
		RPM_SCALE_INTERVAL
	);
}

export function getGraphY(rpm: number, maxRpm: number) {
	return PLOT_BOTTOM - (rpm / maxRpm) * PLOT_HEIGHT;
}

function getGraphX(ratio: number, finalRatio: number) {
	return PLOT_LEFT + PLOT_WIDTH * (finalRatio / ratio);
}

export function formatRpmScaleLabel(rpm: number) {
	return String(Math.floor(rpm / RPM_SCALE_INTERVAL));
}

export function buildRpmGridLines(maxRpm: number) {
	const gridInterval = maxRpm / RPM_GRID_LINE_COUNT;

	return Array.from(
		{ length: RPM_GRID_LINE_COUNT - 1 },
		(_, index) => gridInterval * (index + 1),
	);
}

export function buildGearSegments({
	gearRatios,
	maxRpm,
	shiftRpm,
}: {
	gearRatios: number[] | null;
	maxRpm: number;
	shiftRpm: number;
}): GearSegment[] {
	const finalRatio = gearRatios?.[gearRatios.length - 1];

	if (gearRatios === null || finalRatio === undefined) {
		return [];
	}

	// Graph geometry uses canonical two-decimal ratios to match calculations.
	return gearRatios.map((ratio, index) => {
		const x2 = getGraphX(ratio, finalRatio);

		if (index === 0) {
			return {
				gear: index + 1,
				x1: PLOT_LEFT,
				x2,
				y1: PLOT_BOTTOM,
				y2: getGraphY(shiftRpm, maxRpm),
			};
		}

		const previousRatio = gearRatios[index - 1] ?? ratio;

		return {
			gear: index + 1,
			x1: getGraphX(previousRatio, finalRatio),
			x2,
			y1: getGraphY(shiftRpm * (ratio / previousRatio), maxRpm),
			y2: getGraphY(shiftRpm, maxRpm),
		};
	});
}
