import { buildGraphModel } from "@/domain/gear-graph-model";
import type { CalculatorResult } from "@/domain/gearing";

const Y_AXIS_LABEL_X = 56;

type GearRatioGraphProps = {
	result: CalculatorResult;
};

export function GearRatioGraph({ result }: GearRatioGraphProps) {
	const model = buildGraphModel(result);

	return (
		<svg
			aria-label="기어비 그래프"
			className="mx-auto block w-full max-w-md text-foreground"
			fontSize={24}
			role="img"
			style={{ aspectRatio: `${model.canvasWidth} / ${model.canvasHeight}` }}
			viewBox={model.viewBox}
		>
			<text
				className="fill-muted-foreground"
				dominantBaseline="central"
				textAnchor="middle"
				transform={`rotate(-90 12 ${model.canvasHeight / 2})`}
				x="12"
				y={model.canvasHeight / 2}
			>
				RPM (×1000)
			</text>
			{model.yAxisLabels.map((label) => (
				<text
					className="fill-foreground tabular-nums"
					dominantBaseline="central"
					key={label.text}
					textAnchor="end"
					x={Y_AXIS_LABEL_X}
					y={label.y}
				>
					{label.text}
				</text>
			))}
			{model.gridLineYs.map((y) => (
				<line
					className="stroke-border"
					data-testid="rpm-grid-line"
					strokeWidth="2"
					key={y}
					x1={model.plot.left}
					x2={model.plot.right}
					y1={y}
					y2={y}
				/>
			))}
			<line
				className="stroke-destructive"
				data-testid="redline"
				strokeWidth="5"
				x1={model.plot.left}
				x2={model.plot.right}
				y1={model.redlineY}
				y2={model.redlineY}
			/>
			{model.segments.map((segment) => (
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
				x1={model.plot.left}
				x2={model.plot.left}
				y1={model.plot.top}
				y2={model.plot.bottom}
			/>
			<line
				className="stroke-foreground"
				data-testid="origin-line"
				strokeWidth="2"
				x1={model.plot.left}
				x2={model.plot.right}
				y1={model.plot.bottom}
				y2={model.plot.bottom}
			/>
		</svg>
	);
}
