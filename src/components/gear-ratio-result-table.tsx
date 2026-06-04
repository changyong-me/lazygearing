import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { GearRow } from "@/gear-ratio/domain";

type GearRatioResultTableProps = {
	rows: GearRow[];
};

export function GearRatioResultTable({ rows }: GearRatioResultTableProps) {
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
				{rows.map((row) => (
					<TableRow key={row.gear}>
						<TableCell className="font-medium">{row.gear}</TableCell>
						<TableCell className="text-right tabular-nums">
							{row.ratio}
						</TableCell>
						<TableCell className="text-right tabular-nums">
							{row.shiftAfterRpm}
						</TableCell>
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}
