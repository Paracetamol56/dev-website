<script lang="ts">
	import Slider from '$lib/components/ui/Slider.svelte';
	import * as d3 from 'd3';
	import { writable } from 'svelte/store';
	import Figure from './Figure.svelte';
	import { lineLight } from './lens';

	const LENGTH = 200;
	const THICKNESS = 3;
	const REACH = 95;
	const TOP = 24;
	const BOTTOM = 8;

	const radius = writable([60]);
	let pixel = { x: 100, y: -28 };
	let width = 0;

	$: split = width * 0.64;
	$: unit = split / (LENGTH + 140);
	$: height = 2 * REACH * unit + TOP + BOTTOM;
	$: px = d3
		.scaleLinear()
		.domain([-70, LENGTH + 70])
		.range([0, split]);
	$: py = d3
		.scaleLinear()
		.domain([-REACH, REACH])
		.range([TOP, height - BOTTOM]);
	$: lightX = d3
		.scaleLinear()
		.domain([0, 0.13])
		.range([split + 16, width - 8]);

	$: R = $radius[0];
	$: current = lineLight(pixel.x, pixel.y, LENGTH, R, THICKNESS);
	$: touches = Math.abs(pixel.y) < R;
	$: coveredFrom = Math.max(0, pixel.x - current.chord);
	$: profile = d3
		.area<number>()
		.y((y) => py(y))
		.x0(lightX(0))
		.x1((y) => lightX(lineLight(pixel.x, y, LENGTH, R, THICKNESS).light));
	$: offsets = [...d3.range(-REACH, REACH + 0.5, 0.5), -R, R].sort(d3.ascending);

	const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
	function place(x: number, y: number) {
		pixel = { x: clamp(x, -65, LENGTH + 65), y: clamp(y, -REACH + 5, REACH - 5) };
	}

	function draggable(node: SVGGElement) {
		d3.select(node).call(
			d3
				.drag<SVGGElement, unknown>()
				.container(() => node.ownerSVGElement as SVGSVGElement)
				.subject(() => ({ x: px(pixel.x), y: py(pixel.y) }))
				.on('drag', (event) => place(px.invert(event.x), py.invert(event.y)))
		);
	}

	function nudge(event: KeyboardEvent) {
		const step = {
			ArrowLeft: [-5, 0],
			ArrowRight: [5, 0],
			ArrowUp: [0, -5],
			ArrowDown: [0, 5]
		}[event.key];
		if (!step) return;
		event.preventDefault();
		place(pixel.x + step[0], pixel.y + step[1]);
	}
</script>

<Figure
	caption="Drag the pixel around the line. The curve on the right is the light received at every height, for the same position along the line."
>
	<Slider label="Blur radius R" min={15} max={90} value={radius} format={(v) => `${v} px`} />
	<div bind:clientWidth={width}>
		{#if width}
			<svg {width} {height} class="block text-xs sm:text-sm">
				<text x={split + 16} y="14" class="fill-ctp-subtext0">Light received</text>

				<circle
					cx={px(pixel.x)}
					cy={py(pixel.y)}
					r={R * unit}
					class="fill-ctp-mauve stroke-ctp-mauve"
					fill-opacity="0.1"
				/>
				<line
					x1={px(0)}
					x2={px(LENGTH)}
					y1={py(0)}
					y2={py(0)}
					class="stroke-ctp-overlay1"
					stroke-width="2"
				/>
				{#if current.covered > 0}
					<line
						x1={px(coveredFrom)}
						x2={px(coveredFrom + current.covered)}
						y1={py(0)}
						y2={py(0)}
						class="stroke-ctp-mauve"
						stroke-width="6"
					/>
					<text
						x={px(coveredFrom + current.covered / 2)}
						y={py(0) + (pixel.y > 0 ? -12 : 20)}
						text-anchor="middle"
						class="fill-ctp-text font-semibold">covered</text
					>
				{/if}
				{#if touches}
					<g class="stroke-ctp-text" fill="none">
						<line x1={px(pixel.x)} x2={px(pixel.x)} y1={py(pixel.y)} y2={py(0)} />
						<line
							x1={px(pixel.x)}
							y1={py(pixel.y)}
							x2={px(pixel.x + current.chord)}
							y2={py(0)}
							stroke-dasharray="4 4"
						/>
					</g>
					{#if Math.abs(pixel.y) > 14}
						<text
							x={px(pixel.x) - 6}
							y={py(pixel.y / 2)}
							dy="0.35em"
							text-anchor="end"
							class="fill-ctp-text italic">y</text
						>
						<text
							x={px(pixel.x + current.chord / 2) + 8}
							y={py(pixel.y / 2) + (pixel.y > 0 ? 6 : -2)}
							class="fill-ctp-text italic">R</text
						>
					{/if}
				{/if}

				<line
					x1={lightX(0)}
					x2={lightX(0)}
					y1={py(-REACH)}
					y2={py(REACH)}
					class="stroke-ctp-surface1"
				/>
				<path d={profile(offsets)} class="fill-ctp-mauve" fill-opacity="0.15" />
				<path d={profile.lineX1()(offsets)} fill="none" class="stroke-ctp-mauve" stroke-width="2" />
				<line
					x1={px(pixel.x)}
					x2={lightX(current.light)}
					y1={py(pixel.y)}
					y2={py(pixel.y)}
					class="stroke-ctp-surface2"
				/>
				<circle
					cx={lightX(current.light)}
					cy={py(pixel.y)}
					r="5"
					class="fill-ctp-mauve stroke-ctp-mantle"
					stroke-width="2"
				/>

				<!-- svelte-ignore a11y-no-noninteractive-tabindex -->
				<g
					use:draggable
					on:keydown={nudge}
					transform="translate({px(pixel.x)},{py(pixel.y)})"
					class="group cursor-grab outline-none"
					style="touch-action: none"
					tabindex="0"
					role="slider"
					aria-label="Pixel, height above or below the line"
					aria-valuemin={-REACH + 5}
					aria-valuemax={REACH - 5}
					aria-valuenow={Math.round(pixel.y)}
				>
					<circle r="22" fill="transparent" />
					<rect
						x="-6"
						y="-6"
						width="12"
						height="12"
						class="fill-ctp-text stroke-ctp-mantle group-focus-visible:stroke-ctp-mauve"
						stroke-width="2"
					/>
				</g>
			</svg>
		{/if}
	</div>
	<p class="content-ignore text-sm tabular-nums text-ctp-subtext0">
		y = {Math.abs(pixel.y).toFixed(0)} px, chord = {current.chord.toFixed(0)} px, covered =
		<strong class="text-ctp-text">{current.covered.toFixed(0)} px</strong>, light =
		<strong class="text-ctp-text">{current.light.toFixed(3)}</strong>
	</p>
</Figure>
