import { cn } from "@/lib/utils";

/**
 * The BMW M tricolor stripe (light blue → dark blue → red).
 * A brand-signature divider/accent — never a fill or action surface.
 */
export function MStripe({ className }: { className?: string }) {
	return (
		<div aria-hidden className={cn("flex h-1 overflow-hidden", className)}>
			<div className="flex-1 bg-m-blue-light" />
			<div className="flex-1 bg-m-blue-dark" />
			<div className="flex-1 bg-m-red" />
		</div>
	);
}
