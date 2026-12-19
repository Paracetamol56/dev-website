<script lang="ts">
	import Slider from '$lib/components/ui/Slider.svelte';
	import * as d3 from 'd3';
	import { writable } from 'svelte/store';
	import Figure from './Figure.svelte';
	import { lineLight, paint } from './lens';

	const HEIGHT = 130;
	const points = writable([6]);

	let width = 0;
	let discs: HTMLCanvasElement;
	let formula: HTMLCanvasElement;

	$: radius = Math.min(42, width * 0.09);
	$: start = radius + 12;
	$: length = Math.max(width - 2 * start, 1);
	// Keeps the middle of the line equally bright at every size
	$: thickness = radius * 1.4;
	$: count = $points[0];
	$: centers = d3.range(count).map((i) => start + ((i + 0.5) / count) * length);

	$: if (discs && width) {
		const share = (thickness * length) / count / (Math.PI * radius * radius);
		paint(discs, width, HEIGHT, (x, y) => {
			const chord = Math.sqrt(Math.max(radius ** 2 - (y - HEIGHT / 2) ** 2, 0));
			return chord
				? share * (d3.bisectRight(centers, x + chord) - d3.bisectLeft(centers, x - chord))
				: 0;
		});
	}
	$: if (formula && width) {
		paint(
			formula,
			width,
			HEIGHT,
			(x, y) => lineLight(x - start, y - HEIGHT / 2, length, radius, thickness).light
		);
	}
</script>

<Figure caption="The same line, as a sum of blur discs and as a single formula.">
	<Slider label="Points on the line" min={1} max={100} value={points} />
	<div bind:clientWidth={width} class="flex flex-col gap-2 text-sm text-ctp-subtext0">
		<span>{count} {count === 1 ? 'disc' : 'discs'}, added together</span>
		<div class="relative">
			<canvas
				bind:this={discs}
				class="block w-full rounded"
				style="height: {HEIGHT}px"
				aria-label="Sum of {count} overlapping blur discs"
			/>
			<svg {width} height={HEIGHT} class="absolute inset-0" aria-hidden="true">
				{#each centers as x}
					<circle
						cx={x}
						cy={HEIGHT / 2}
						r={radius}
						fill="none"
						stroke="#fff"
						stroke-opacity={Math.min(0.5, 2.5 / count)}
					/>
					{#if count <= 40}
						<circle cx={x} cy={HEIGHT / 2} r="1.5" fill="#fff" />
					{/if}
				{/each}
			</svg>
		</div>
		<span class="mt-2">The formula, with an infinite number of discs</span>
		<canvas
			bind:this={formula}
			class="block w-full rounded"
			style="height: {HEIGHT}px"
			aria-label="Smooth blurred line given by the formula"
		/>
	</div>
</Figure>
