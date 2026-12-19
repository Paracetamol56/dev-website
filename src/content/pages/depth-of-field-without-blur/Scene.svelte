<script lang="ts">
	import Slider from '$lib/components/ui/Slider.svelte';
	import Switch from '$lib/components/ui/Switch.svelte';
	import * as d3 from 'd3';
	import { onMount } from 'svelte';
	import { writable } from 'svelte/store';
	import { HEADER } from './lens';
	import { createScene } from './scene';

	const aperture = writable([HEADER.aperture]);
	const focus = writable([HEADER.focus]);
	const outline = writable(false);

	let canvas: HTMLCanvasElement;
	let supported = true;
	let draw = () => {};

	$: $aperture, $focus, $outline, draw();

	onMount(() => {
		const scene = createScene(canvas);
		if (!scene) {
			supported = false;
			return;
		}
		const orbit: [number, number] = [0, 0];
		const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let time = 0;
		let timer: d3.Timer | null = null;
		let sized = false;

		const render = () =>
			scene.render({
				time,
				orbit,
				focus: $focus[0],
				aperture: $aperture[0],
				outline: $outline
			});
		draw = () => {
			if (sized && !timer) render();
		};

		const resizer = new ResizeObserver(() => {
			scene.resize(
				canvas.clientWidth,
				canvas.clientHeight,
				Math.min(window.devicePixelRatio || 1, 2)
			);
			sized = true;
			render();
		});
		resizer.observe(canvas);

		const stop = () => {
			timer?.stop();
			timer = null;
		};
		const observer = new IntersectionObserver(([entry]) => {
			stop();
			if (!entry.isIntersecting || still) return;
			let last = 0;
			timer = d3.timer((elapsed) => {
				time += Math.min(elapsed - last, 100) / 1000;
				last = elapsed;
				render();
			});
		});
		observer.observe(canvas);

		d3.select(canvas).call(
			d3.drag<HTMLCanvasElement, unknown>().on('drag', (event) => {
				orbit[0] -= event.dx * 0.005;
				orbit[1] = Math.min(Math.max(orbit[1] + event.dy * 0.005, -1.5), 0.4);
				draw();
			})
		);

		return () => {
			stop();
			resizer.disconnect();
			observer.disconnect();
			scene.destroy();
		};
	});
</script>

<figure class="my-8">
	<div class="overflow-hidden rounded-md bg-ctp-mantle shadow-md shadow-ctp-crust">
		{#if supported}
			<canvas
				bind:this={canvas}
				class="block aspect-[4/3] w-full cursor-grab bg-[#0c0816] active:cursor-grabbing sm:aspect-[2/1]"
				style="touch-action: pan-y"
				aria-label="Purple wireframe shape between two wireframe spheres, sharp near the focus distance and blurred elsewhere"
			/>
		{:else}
			<p class="content-ignore p-6 text-ctp-red">
				This scene needs WebGL 2 with floating-point render targets, which your browser does not
				offer.
			</p>
		{/if}
		<div class="flex flex-wrap items-center gap-x-10 gap-y-4 p-4 sm:p-6">
			<Slider
				label="Aperture"
				min={0}
				max={0.2}
				step={0.005}
				value={aperture}
				format={(v) => v.toFixed(3)}
			/>
			<Slider
				label="Focus distance"
				min={1.2}
				max={5}
				step={0.05}
				value={focus}
				format={(v) => v.toFixed(2)}
			/>
			<Switch name="outline" label="Show the shapes sent to the GPU" checked={outline} />
		</div>
	</div>
	<figcaption class="mt-3 text-center text-sm text-ctp-subtext0">
		The header, live. Drag it to turn around the shape.
	</figcaption>
</figure>
