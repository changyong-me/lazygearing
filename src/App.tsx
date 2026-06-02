import { Button } from "@/components/ui/button";

function App() {
	return (
		<main className="flex min-h-svh items-center justify-center p-6">
			<section
				aria-labelledby="app-title"
				className="w-full max-w-md space-y-4"
			>
				<div className="space-y-2">
					<h1 id="app-title">LazyGearing</h1>
					<p>Project foundation for the gear ratio calculator.</p>
				</div>
				<Button type="button" disabled>
					Calculator setup pending
				</Button>
			</section>
		</main>
	);
}

export default App;
