import { useLayoutEffect, useMemo, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";

const GEAR_COUNT_OPTIONS = [3, 4, 5, 6, 7, 8, 9, 10];
const DEFAULT_GEAR_COUNT = 6;
const DEFAULT_UNIFORMITY_PERCENT = 50;
const DEFAULT_SHIFT_RPM = 9000;
const EMPTY_VALUE = "—";
const MIN_GEAR_RATIO = 0.48;
const MAX_GEAR_RATIO = 6;

const numberFormatter = new Intl.NumberFormat("en-US");

type GearRow = {
	gear: string;
	ratio: string;
	shiftAfterRpm: string;
};

type GearRatioField = "first" | "last";

type GearRatioError = {
	kind: "individual" | "relationship";
	message: string;
};

type GearRatioInput = {
	dirty: boolean;
	error: GearRatioError | null;
	value: string;
};

type GearRatioInputs = Record<GearRatioField, GearRatioInput>;

type ValidGearRatio = {
	formatted: string;
	value: number;
};

type GearRatioValidation =
	| {
			error: GearRatioError;
			valid: false;
	  }
	| ({
			valid: true;
	  } & ValidGearRatio);

const initialGearRatioInputs: GearRatioInputs = {
	first: {
		dirty: false,
		error: null,
		value: "",
	},
	last: {
		dirty: false,
		error: null,
		value: "",
	},
};

const relationshipErrors: Record<GearRatioField, GearRatioError> = {
	first: {
		kind: "relationship",
		message: "마지막 단 기어비 이상으로 입력하세요",
	},
	last: {
		kind: "relationship",
		message: "1단 기어비 이하로 입력하세요",
	},
};

function formatNumber(value: number) {
	return numberFormatter.format(value);
}

function hasMoreThanTwoDecimals(value: string) {
	const decimalPart = value.split(".")[1];

	return decimalPart !== undefined && decimalPart.length > 2;
}

function validateGearRatio(value: string): GearRatioValidation {
	if (value === "") {
		return {
			error: {
				kind: "individual",
				message: "값을 입력하세요",
			},
			valid: false,
		};
	}

	const parsed = Number(value);

	if (Number.isNaN(parsed)) {
		return {
			error: {
				kind: "individual",
				message: "숫자를 입력하세요",
			},
			valid: false,
		};
	}

	if (hasMoreThanTwoDecimals(value)) {
		return {
			error: {
				kind: "individual",
				message: "소수점 둘째 자리까지 입력하세요",
			},
			valid: false,
		};
	}

	if (parsed < MIN_GEAR_RATIO || parsed > MAX_GEAR_RATIO) {
		return {
			error: {
				kind: "individual",
				message: "0.48부터 6.00까지 입력하세요",
			},
			valid: false,
		};
	}

	return {
		formatted: parsed.toFixed(2),
		valid: true,
		value: parsed,
	};
}

function roundGearRatio(value: number) {
	return Math.round(value * 100) / 100;
}

function buildEmptyRows(gearCount: number): GearRow[] {
	return Array.from({ length: gearCount }, (_, index) => ({
		gear: `${index + 1}단`,
		ratio: EMPTY_VALUE,
		shiftAfterRpm: EMPTY_VALUE,
	}));
}

function calculateRows({
	firstGearRatio,
	lastGearRatio,
	gearCount,
	uniformityPercent,
	shiftRpm,
}: {
	firstGearRatio: number | null;
	lastGearRatio: number | null;
	gearCount: number;
	uniformityPercent: number;
	shiftRpm: number;
}): GearRow[] {
	if (firstGearRatio === null || lastGearRatio === null) {
		return buildEmptyRows(gearCount);
	}

	const q = 0.5 + uniformityPercent * 0.005;
	const roundedRatios = Array.from({ length: gearCount }, (_, index) => {
		const p =
			q === 1
				? index / (gearCount - 1)
				: (1 - q ** index) / (1 - q ** (gearCount - 1));
		const rawRatio = firstGearRatio * (lastGearRatio / firstGearRatio) ** p;

		return roundGearRatio(rawRatio);
	});

	return roundedRatios.map((ratio, index) => ({
		gear: `${index + 1}단`,
		ratio: ratio.toFixed(2),
		shiftAfterRpm:
			index === 0
				? EMPTY_VALUE
				: formatNumber(
						Math.round(shiftRpm * (ratio / roundedRatios[index - 1])),
					),
	}));
}

function App() {
	const [gearRatioInputs, setGearRatioInputs] = useState<GearRatioInputs>(
		initialGearRatioInputs,
	);
	const [committedGearRatios, setCommittedGearRatios] = useState<{
		first: number;
		last: number;
	} | null>(null);
	const [pendingSelectionField, setPendingSelectionField] =
		useState<GearRatioField | null>(null);
	const [gearCount, setGearCount] = useState(DEFAULT_GEAR_COUNT);
	const [uniformityPercent, setUniformityPercent] = useState(
		DEFAULT_UNIFORMITY_PERCENT,
	);
	const [shiftRpm, setShiftRpm] = useState(DEFAULT_SHIFT_RPM);
	const firstGearRatioRef = useRef<HTMLInputElement>(null);
	const lastGearRatioRef = useRef<HTMLInputElement>(null);

	const rows = useMemo(
		() =>
			calculateRows({
				firstGearRatio: committedGearRatios?.first ?? null,
				lastGearRatio: committedGearRatios?.last ?? null,
				gearCount,
				uniformityPercent,
				shiftRpm,
			}),
		[committedGearRatios, gearCount, uniformityPercent, shiftRpm],
	);

	useLayoutEffect(() => {
		if (pendingSelectionField === null) {
			return;
		}

		const input =
			pendingSelectionField === "first"
				? firstGearRatioRef.current
				: lastGearRatioRef.current;

		input?.select();
		setPendingSelectionField(null);
	}, [pendingSelectionField]);

	const handleGearRatioChange = (field: GearRatioField, value: string) => {
		setGearRatioInputs((currentInputs) => {
			const currentInput = currentInputs[field];
			const otherField = field === "first" ? "last" : "first";
			const nextInputs: GearRatioInputs = {
				...currentInputs,
				[field]: {
					...currentInput,
					dirty: true,
					value,
				},
			};

			if (currentInput.error === null) {
				return nextInputs;
			}

			const currentValidation = validateGearRatio(value.trim());

			if (!currentValidation.valid) {
				nextInputs[field] = {
					...nextInputs[field],
					error: currentValidation.error,
				};

				if (
					currentInput.error.kind === "relationship" &&
					currentInputs[otherField].error?.kind === "relationship"
				) {
					nextInputs[otherField] = {
						...nextInputs[otherField],
						error: null,
					};
				}

				return nextInputs;
			}

			if (currentInput.error.kind !== "relationship") {
				nextInputs[field] = {
					...nextInputs[field],
					error: null,
				};

				return nextInputs;
			}

			const otherValidation = validateGearRatio(
				currentInputs[otherField].value.trim(),
			);

			if (!otherValidation.valid) {
				nextInputs[field] = {
					...nextInputs[field],
					error: null,
				};

				return nextInputs;
			}

			const firstValue =
				field === "first" ? currentValidation.value : otherValidation.value;
			const lastValue =
				field === "last" ? currentValidation.value : otherValidation.value;

			if (firstValue < lastValue) {
				nextInputs.first = {
					...nextInputs.first,
					error: relationshipErrors.first,
				};
				nextInputs.last = {
					...nextInputs.last,
					error: relationshipErrors.last,
				};

				return nextInputs;
			}

			nextInputs.first = {
				...nextInputs.first,
				error:
					nextInputs.first.error?.kind === "relationship"
						? null
						: nextInputs.first.error,
			};
			nextInputs.last = {
				...nextInputs.last,
				error:
					nextInputs.last.error?.kind === "relationship"
						? null
						: nextInputs.last.error,
			};

			return nextInputs;
		});
	};

	const commitGearRatio = (field: GearRatioField, source: "blur" | "enter") => {
		const currentInput = gearRatioInputs[field];

		if (!currentInput.dirty) {
			return;
		}

		const otherField = field === "first" ? "last" : "first";
		const trimmedValue = currentInput.value.trim();
		const currentValidation = validateGearRatio(trimmedValue);
		let nextInputs: GearRatioInputs = {
			...gearRatioInputs,
			[field]: {
				...currentInput,
				value: trimmedValue,
			},
		};

		if (!currentValidation.valid) {
			nextInputs[field] = {
				...nextInputs[field],
				error: currentValidation.error,
			};

			if (gearRatioInputs[otherField].error?.kind === "relationship") {
				nextInputs[otherField] = {
					...gearRatioInputs[otherField],
					error: null,
				};
			}

			setGearRatioInputs(nextInputs);
			return;
		}

		nextInputs[field] = {
			...nextInputs[field],
			error: null,
			value: currentValidation.formatted,
		};

		if (source === "enter") {
			setPendingSelectionField(field);
		}

		const otherValidation = validateGearRatio(
			gearRatioInputs[otherField].value.trim(),
		);

		if (!otherValidation.valid) {
			if (nextInputs[otherField].error?.kind === "relationship") {
				nextInputs[otherField] = {
					...nextInputs[otherField],
					error: null,
				};
			}

			setGearRatioInputs(nextInputs);
			return;
		}

		const firstValue =
			field === "first" ? currentValidation.value : otherValidation.value;
		const lastValue =
			field === "last" ? currentValidation.value : otherValidation.value;

		if (firstValue < lastValue) {
			nextInputs = {
				first: {
					...nextInputs.first,
					error: relationshipErrors.first,
				},
				last: {
					...nextInputs.last,
					error: relationshipErrors.last,
				},
			};

			setGearRatioInputs(nextInputs);
			return;
		}

		nextInputs = {
			first: {
				...nextInputs.first,
				error: null,
			},
			last: {
				...nextInputs.last,
				error: null,
			},
		};

		setGearRatioInputs(nextInputs);
		setCommittedGearRatios({
			first: firstValue,
			last: lastValue,
		});
	};

	return (
		<main className="min-h-svh p-6">
			<section
				aria-labelledby="app-title"
				className="mx-auto max-w-4xl space-y-6"
			>
				<h1 id="app-title">LazyGearing</h1>

				<div className="grid gap-4 md:grid-cols-2">
					<div className="space-y-2">
						<Label htmlFor="first-gear-ratio">1단 기어비</Label>
						<Input
							aria-describedby={
								gearRatioInputs.first.error
									? "first-gear-ratio-error"
									: undefined
							}
							aria-invalid={gearRatioInputs.first.error ? true : undefined}
							id="first-gear-ratio"
							inputMode="decimal"
							placeholder="2.89"
							ref={firstGearRatioRef}
							type="text"
							value={gearRatioInputs.first.value}
							onBlur={() => commitGearRatio("first", "blur")}
							onChange={(event) =>
								handleGearRatioChange("first", event.target.value)
							}
							onKeyDown={(event) => {
								if (event.key === "Enter") {
									event.preventDefault();
									commitGearRatio("first", "enter");
								}
							}}
						/>
						{gearRatioInputs.first.error ? (
							<p
								id="first-gear-ratio-error"
								className="text-sm text-destructive"
							>
								{gearRatioInputs.first.error.message}
							</p>
						) : null}
					</div>

					<div className="space-y-2">
						<Label htmlFor="last-gear-ratio">마지막 단 기어비</Label>
						<Input
							aria-describedby={
								gearRatioInputs.last.error ? "last-gear-ratio-error" : undefined
							}
							aria-invalid={gearRatioInputs.last.error ? true : undefined}
							id="last-gear-ratio"
							inputMode="decimal"
							placeholder="0.78"
							ref={lastGearRatioRef}
							type="text"
							value={gearRatioInputs.last.value}
							onBlur={() => commitGearRatio("last", "blur")}
							onChange={(event) =>
								handleGearRatioChange("last", event.target.value)
							}
							onKeyDown={(event) => {
								if (event.key === "Enter") {
									event.preventDefault();
									commitGearRatio("last", "enter");
								}
							}}
						/>
						{gearRatioInputs.last.error ? (
							<p
								id="last-gear-ratio-error"
								className="text-sm text-destructive"
							>
								{gearRatioInputs.last.error.message}
							</p>
						) : null}
					</div>

					<div className="space-y-2">
						<Label id="gear-count-label">기어 수</Label>
						<Select
							value={String(gearCount)}
							onValueChange={(value) => setGearCount(Number(value))}
						>
							<SelectTrigger aria-labelledby="gear-count-label">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{GEAR_COUNT_OPTIONS.map((option) => (
									<SelectItem key={option} value={String(option)}>
										{option}단
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<div className="space-y-2">
						<Label>균일도 {uniformityPercent}%</Label>
						<Slider
							aria-label="균일도"
							max={100}
							min={0}
							step={1}
							value={[uniformityPercent]}
							onValueChange={(value) =>
								setUniformityPercent(value[0] ?? DEFAULT_UNIFORMITY_PERCENT)
							}
						/>
					</div>

					<div className="space-y-2 md:col-span-2">
						<Label>변속 RPM {formatNumber(shiftRpm)}</Label>
						<Slider
							aria-label="변속 RPM"
							max={15000}
							min={3000}
							step={100}
							value={[shiftRpm]}
							onValueChange={(value) =>
								setShiftRpm(value[0] ?? DEFAULT_SHIFT_RPM)
							}
						/>
					</div>
				</div>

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
								<TableCell>{row.gear}</TableCell>
								<TableCell className="text-right">{row.ratio}</TableCell>
								<TableCell className="text-right">
									{row.shiftAfterRpm}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</section>
		</main>
	);
}

export default App;
