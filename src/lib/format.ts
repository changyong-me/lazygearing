const rpmFormatter = new Intl.NumberFormat("en-US");

/** Formats an official two-decimal Ratio for display, e.g. "2.89". */
export function formatRatio(ratio: number): string {
	return ratio.toFixed(2);
}

/** Formats an RPM with thousands grouping, e.g. "9,000". */
export function formatRpm(rpm: number): string {
	return rpmFormatter.format(rpm);
}
