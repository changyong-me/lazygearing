import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { CalculatorResult } from "@/domain/gearing";
import { formatNumber } from "@/lib/format";

type GearRatioResultTableProps = {
	result: CalculatorResult;
};

export function GearRatioResultTable({ result }: GearRatioResultTableProps) {
	return (
		<Table aria-label="기어비 계산 결과">
			<TableHeader>
				<TableRow>
					<TableHead>기어</TableHead>
					<TableHead className="text-right">기어비</TableHead>
					<TableHead className="text-right">변속 후 RPM</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{result.ratios.map((ratio, index) => {
					const gear = `${index + 1}단`;
					const postShiftRpm = result.postShiftRpms[index];

					return (
						<TableRow key={gear}>
							<TableCell className="font-medium">{gear}</TableCell>
							<TableCell className="text-right tabular-nums">
								{ratio.toFixed(2)}
							</TableCell>
							<TableCell className="text-right tabular-nums">
								{postShiftRpm === null
									? "—"
									: formatNumber(Math.round(postShiftRpm))}
							</TableCell>
						</TableRow>
					);
				})}
			</TableBody>
		</Table>
	);
}
