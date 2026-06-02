import {
	buildGearSegments,
	buildRpmGridLines,
	calculateMaxRpm,
	formatRpmScaleLabel,
	getGraphY,
	graphDimensions,
} from "@/gear-ratio/graph-coordinates";

const {
	GRAPH_HEIGHT,
	GRAPH_WIDTH,
	PLOT_BOTTOM,
	PLOT_HEIGHT,
	PLOT_LEFT,
	PLOT_RIGHT,
	PLOT_TOP,
	PLOT_WIDTH,
} = graphDimensions;

type GearRatioGraphProps = {
	gearRatios: number[] | null;
	shiftRpm: number;
};

export function GearRatioGraph({ gearRatios, shiftRpm }: GearRatioGraphProps) {
	const maxRpm = calculateMaxRpm(shiftRpm);
	const middleRpm = maxRpm / 2;
	const redlineY = getGraphY(shiftRpm, maxRpm);
	const gridLines = buildRpmGridLines(maxRpm);
	const gearSegments = buildGearSegments({
		gearRatios,
		maxRpm,
		shiftRpm,
	});

	return (
		<svg
			aria-label="기어비 그래프"
			className="block aspect-[5/3] w-full text-foreground"
			role="img"
			viewBox={`0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`}
		>
			<text
				className="fill-muted-foreground text-[12px]"
				textAnchor="middle"
				transform={`rotate(-90 18 ${GRAPH_HEIGHT / 2})`}
				x="18"
				y={GRAPH_HEIGHT / 2}
			>
				RPM (x1000)
			</text>
			<text
				className="fill-muted-foreground text-[12px]"
				textAnchor="end"
				x={PLOT_LEFT - 12}
				y={PLOT_BOTTOM}
			>
				0
			</text>
			<text
				className="fill-muted-foreground text-[12px]"
				textAnchor="end"
				x={PLOT_LEFT - 12}
				y={getGraphY(middleRpm, maxRpm)}
			>
				{formatRpmScaleLabel(middleRpm)}
			</text>
			<text
				className="fill-muted-foreground text-[12px]"
				textAnchor="end"
				x={PLOT_LEFT - 12}
				y={getGraphY(maxRpm, maxRpm)}
			>
				{formatRpmScaleLabel(maxRpm)}
			</text>
			<rect
				className="fill-none stroke-foreground"
				data-testid="plot-box"
				height={PLOT_HEIGHT}
				width={PLOT_WIDTH}
				x={PLOT_LEFT}
				y={PLOT_TOP}
			/>
			<line
				className="stroke-foreground"
				data-testid="origin-line"
				x1={PLOT_LEFT}
				x2={PLOT_LEFT}
				y1={PLOT_TOP}
				y2={PLOT_BOTTOM}
			/>
			<line
				className="stroke-foreground"
				data-testid="origin-line"
				x1={PLOT_LEFT}
				x2={PLOT_RIGHT}
				y1={PLOT_BOTTOM}
				y2={PLOT_BOTTOM}
			/>
			{gridLines.map((rpm) => {
				const y = getGraphY(rpm, maxRpm);

				return (
					<line
						className="stroke-muted-foreground"
						data-testid="rpm-grid-line"
						key={rpm}
						x1={PLOT_LEFT}
						x2={PLOT_RIGHT}
						y1={y}
						y2={y}
					/>
				);
			})}
			{gearSegments.map((segment) => (
				<line
					className="stroke-foreground"
					data-testid="gear-segment"
					key={`gear-${segment.gear}`}
					strokeLinecap="round"
					strokeWidth="2"
					x1={segment.x1}
					x2={segment.x2}
					y1={segment.y1}
					y2={segment.y2}
				/>
			))}
			<line
				className="stroke-destructive"
				data-testid="redline"
				strokeWidth="2"
				x1={PLOT_LEFT}
				x2={PLOT_RIGHT}
				y1={redlineY}
				y2={redlineY}
			/>
		</svg>
	);
}
