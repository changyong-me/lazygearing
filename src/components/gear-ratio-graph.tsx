import type { GearPlan } from "@/domain/gearing";
import {
	buildGearSegments,
	buildRpmGridLines,
	calculateMaxRpm,
	formatRpmScaleLabel,
	getGraphY,
	graphDimensions,
} from "@/gear-ratio/graph-coordinates";

const {
	CANVAS_HEIGHT,
	CANVAS_WIDTH,
	PLOT_BOTTOM,
	PLOT_LEFT,
	PLOT_RIGHT,
	PLOT_TOP,
} = graphDimensions;

type GearRatioGraphProps = {
	plan: GearPlan;
};

export function GearRatioGraph({ plan }: GearRatioGraphProps) {
	const maxRpm = calculateMaxRpm(plan.spec.shiftRpm);
	const middleRpm = maxRpm / 2;
	const redlineY = getGraphY(plan.spec.shiftRpm, maxRpm);
	const gridLines = buildRpmGridLines(maxRpm);
	const gearSegments = buildGearSegments({
		maxRpm,
		plan,
	});

	return (
		<svg
			aria-label="기어비 그래프"
			className="mx-auto block w-full max-w-md text-foreground"
			fontSize={24}
			role="img"
			style={{ aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}` }}
			viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
		>
			<text
				className="fill-muted-foreground"
				dominantBaseline="central"
				textAnchor="middle"
				transform={`rotate(-90 12 ${CANVAS_HEIGHT / 2})`}
				x="12"
				y={CANVAS_HEIGHT / 2}
			>
				RPM (×1000)
			</text>
			<text
				className="fill-foreground tabular-nums"
				dominantBaseline="central"
				textAnchor="end"
				x={PLOT_LEFT - 8}
				y={PLOT_BOTTOM}
			>
				0
			</text>
			<text
				className="fill-foreground tabular-nums"
				dominantBaseline="central"
				textAnchor="end"
				x={PLOT_LEFT - 8}
				y={getGraphY(middleRpm, maxRpm)}
			>
				{formatRpmScaleLabel(middleRpm)}
			</text>
			<text
				className="fill-foreground tabular-nums"
				dominantBaseline="central"
				textAnchor="end"
				x={PLOT_LEFT - 8}
				y={getGraphY(maxRpm, maxRpm)}
			>
				{formatRpmScaleLabel(maxRpm)}
			</text>
			{gridLines.map((rpm) => {
				const y = getGraphY(rpm, maxRpm);

				return (
					<line
						className="stroke-border"
						data-testid="rpm-grid-line"
						strokeWidth="2"
						key={rpm}
						x1={PLOT_LEFT}
						x2={PLOT_RIGHT}
						y1={y}
						y2={y}
					/>
				);
			})}
			<line
				className="stroke-destructive"
				data-testid="redline"
				strokeWidth="5"
				x1={PLOT_LEFT}
				x2={PLOT_RIGHT}
				y1={redlineY}
				y2={redlineY}
			/>
			{gearSegments.map((segment) => (
				<line
					className="stroke-foreground"
					data-testid="gear-segment"
					key={`gear-${segment.gear}`}
					strokeLinecap="round"
					strokeWidth="5"
					x1={segment.x1}
					x2={segment.x2}
					y1={segment.y1}
					y2={segment.y2}
				/>
			))}
			<line
				className="stroke-foreground"
				data-testid="origin-line"
				strokeWidth="2"
				x1={PLOT_LEFT}
				x2={PLOT_LEFT}
				y1={PLOT_TOP}
				y2={PLOT_BOTTOM}
			/>
			<line
				className="stroke-foreground"
				data-testid="origin-line"
				strokeWidth="2"
				x1={PLOT_LEFT}
				x2={PLOT_RIGHT}
				y1={PLOT_BOTTOM}
				y2={PLOT_BOTTOM}
			/>
		</svg>
	);
}
