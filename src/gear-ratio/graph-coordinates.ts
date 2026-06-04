const GRAPH_WIDTH = 500;
const GRAPH_HEIGHT = 300;
const PLOT_LEFT = 88;
const PLOT_TOP = 24;
const PLOT_RIGHT = 484;
const PLOT_BOTTOM = 276;
const PLOT_WIDTH = PLOT_RIGHT - PLOT_LEFT;
const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;
const RPM_GRID_LINE_COUNT = 8;
const RPM_SCALE_INTERVAL = 1000;
const REDLINE_MAX_SCALE_RATIO =
	(RPM_GRID_LINE_COUNT - 0.5) / RPM_GRID_LINE_COUNT;

export const graphDimensions = {
	GRAPH_HEIGHT,
	GRAPH_WIDTH,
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
		{ length: RPM_GRID_LINE_COUNT },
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
