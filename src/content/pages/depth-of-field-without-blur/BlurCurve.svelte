<script lang="ts">
	import Slider from '$lib/components/ui/Slider.svelte';
	import * as d3 from 'd3';
	import { writable } from 'svelte/store';
	import Figure from './Figure.svelte';
	import { HEADER, blurRadius } from './lens';

	const HEIGHT = 320;
	const MARGIN = { top: 24, right: 16, bottom: 44, left: 44 };
	const FOCAL = 0.75 * HEADER.width;
	const CAP = 0.12 * HEADER.height;
	const DEPTHS = d3.range(0.5, 6.001, 0.02);

	const aperture = writable([HEADER.aperture]);
	const focus = writable([HEADER.focus]);

	let width = 0;
	let hovered: number | null = null;

	$: x = d3
		.scaleLinear()
		.domain([0.5, 6])
		.range([MARGIN.left, width - MARGIN.right]);
	const y = d3
		.scaleLinear()
		.domain([0, 100])
		.range([HEIGHT - MARGIN.bottom, MARGIN.top]);

	$: blurAt = (depth: number) => Math.min(blurRadius(depth, $focus[0], $aperture[0], FOCAL), CAP);
	$: samples = [...DEPTHS, $focus[0]].sort(d3.ascending);
	$: line = d3
		.line<number>()
		.x((depth) => x(depth))
		.y((depth) => y(blurAt(depth)))(samples);
	$: probe = hovered ?? 4;
	$: far = Math.min((FOCAL * $aperture[0]) / $focus[0], CAP);

	function move(event: PointerEvent) {
		const [px] = d3.pointer(event, event.currentTarget);
		hovered = Math.min(Math.max(x.invert(px), 0.5), 6);
	}
</script>

<Figure
	caption="Blur radius by distance, for a header {HEADER.width} × {HEADER.height} pixels large. Point at the curve to see the disc at its real size."
>
	<div class="flex flex-wrap gap-x-10 gap-y-4">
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
			min={1}
			max={5}
			step={0.05}
			value={focus}
			format={(v) => v.toFixed(2)}
		/>
	</div>
	<p class="content-ignore text-sm text-ctp-subtext0">
		At distance <strong class="text-ctp-text">{probe.toFixed(1)}</strong>, a point becomes a disc of
		radius <strong class="text-ctp-text">{blurAt(probe).toFixed(0)} px</strong>. Very far away, the
		radius settles at <strong class="text-ctp-text">{far.toFixed(0)} px</strong>.
	</p>
	<div bind:clientWidth={width}>
		{#if width}
			<!-- svelte-ignore a11y-no-static-element-interactions -->
			<svg
				{width}
				height={HEIGHT}
				class="block text-xs"
				role="img"
				aria-label="The blur radius is zero at the focus distance, rises steeply in front of it and slowly levels off behind it"
				on:pointermove={move}
				on:pointerleave={() => (hovered = null)}
			>
				{#each y.ticks(5) as tick}
					<line
						x1={MARGIN.left}
						x2={width - MARGIN.right}
						y1={y(tick)}
						y2={y(tick)}
						class="stroke-ctp-surface0"
					/>
					<text
						x={MARGIN.left - 8}
						y={y(tick)}
						dy="0.32em"
						text-anchor="end"
						class="fill-ctp-subtext0">{tick}</text
					>
				{/each}
				{#each d3.range(1, 7) as tick}
					<text
						x={x(tick)}
						y={HEIGHT - MARGIN.bottom + 18}
						text-anchor="middle"
						class="fill-ctp-subtext0">{tick}</text
					>
				{/each}
				<text x={MARGIN.left - 36} y={12} class="fill-ctp-subtext0">Blur radius (px)</text>
				<text x={width - MARGIN.right} y={HEIGHT - 8} text-anchor="end" class="fill-ctp-subtext0"
					>Distance to the camera</text
				>

				<line
					x1={x($focus[0])}
					x2={x($focus[0])}
					y1={MARGIN.top}
					y2={y(0)}
					class="stroke-ctp-subtext0"
					stroke-width="1.5"
					stroke-dasharray="6 4"
				/>
				<text x={x($focus[0]) + 8} y={MARGIN.top + 10} class="fill-ctp-text">focus</text>

				<circle
					cx={x(probe)}
					cy={y(blurAt(probe))}
					r={blurAt(probe)}
					class="pointer-events-none fill-ctp-mauve"
					fill-opacity="0.18"
				/>
				<path
					d={line}
					fill="none"
					class="stroke-ctp-mauve"
					stroke-width="2"
					stroke-linejoin="round"
				/>
				<line
					x1={x(probe)}
					x2={x(probe)}
					y1={y(blurAt(probe))}
					y2={y(0)}
					class="stroke-ctp-overlay0"
				/>
				<circle
					cx={x(probe)}
					cy={y(blurAt(probe))}
					r="5"
					class="fill-ctp-mauve stroke-ctp-mantle"
					stroke-width="2"
				/>
			</svg>
		{/if}
	</div>
</Figure>
