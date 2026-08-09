import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { CalculatorResult } from "@/domain/gearing";
import { formatRatio, formatRpm } from "@/lib/format";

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
				{result.gears.map((gear, index) => {
					const label = `${index + 1}단`;

					return (
						<TableRow key={label}>
							<TableCell className="font-medium">{label}</TableCell>
							<TableCell className="text-right tabular-nums">
								{formatRatio(gear.ratio)}
							</TableCell>
							<TableCell className="text-right tabular-nums">
								{gear.postShiftRpm === null
									? "—"
									: formatRpm(gear.postShiftRpm)}
							</TableCell>
						</TableRow>
					);
				})}
			</TableBody>
		</Table>
	);
}
