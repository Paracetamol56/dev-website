<script lang="ts">
	import * as d3 from 'd3';
	import Figure from './Figure.svelte';
	import { compress } from './lens';

	const HEIGHT = 280;
	const MARGIN = { top: 28, right: 16, bottom: 44, left: 44 };
	const MAX = 4;
	const PURPLE = [130, 81, 233].map((c) => c / 255);
	const VALUES = d3.range(0, MAX + 0.01, 0.02);
	const CROSSINGS = d3.range(1, 11);

	const curves = [
		{
			name: 'Cut at 1',
			apply: (x: number) => Math.min(x, 1),
			stroke: 'stroke-ctp-peach',
			dot: 'fill-ctp-peach',
			key: 'bg-ctp-peach'
		},
		{
			name: 'Compressed',
			apply: compress,
			stroke: 'stroke-ctp-mauve',
			dot: 'fill-ctp-mauve',
			key: 'bg-ctp-mauve'
		}
	];

	let width = 0;
	let hovered: number | null = null;
	$: probe = hovered ?? 1;

	$: x = d3
		.scaleLinear()
		.domain([0, MAX])
		.range([MARGIN.left, width - MARGIN.right]);
	const y = d3
		.scaleLinear()
		.domain([0, 1])
		.range([HEIGHT - MARGIN.bottom, MARGIN.top]);
	$: line = (apply: (x: number) => number) =>
		d3
			.line<number>()
			.x((v) => x(v))
			.y((v) => y(apply(v)))(VALUES);

	const swatch = (lines: number, apply: (x: number) => number) =>
		`rgb(${PURPLE.map((c) => Math.round(apply(c * lines * 0.6) * 255)).join()})`;

	function move(event: PointerEvent) {
		const [px] = d3.pointer(event, event.currentTarget);
		hovered = Math.min(Math.max(x.invert(px), 0), MAX);
	}
</script>

<Figure
	caption="Top: how accumulated light becomes brightness. Bottom: a purple pixel crossed by 1 to 10 lines."
>
	<div class="flex flex-wrap gap-x-6 gap-y-1 text-sm text-ctp-subtext0">
		<span class="tabular-nums">Light {probe.toFixed(2)}</span>
		{#each curves as { name, apply, key }}
			<span class="flex items-center gap-2">
				<span class="block h-0.5 w-5 {key}" />
				{name} <strong class="tabular-nums text-ctp-text">{apply(probe).toFixed(2)}</strong>
			</span>
		{/each}
	</div>
	<div bind:clientWidth={width}>
		{#if width}
			<!-- svelte-ignore a11y-no-static-element-interactions -->
			<svg
				{width}
				height={HEIGHT}
				class="block text-xs"
				role="img"
				aria-label="Cutting reaches full brightness at 1 and stays flat, while the compressed curve keeps rising slowly towards 1"
				on:pointermove={move}
				on:pointerleave={() => (hovered = null)}
			>
				{#each [0, 0.25, 0.5, 0.75, 1] as tick}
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
				{#each d3.range(0, MAX + 1) as tick}
					<text
						x={x(tick)}
						y={HEIGHT - MARGIN.bottom + 18}
						text-anchor="middle"
						class="fill-ctp-subtext0">{tick}</text
					>
				{/each}
				<text x="4" y="12" class="fill-ctp-subtext0">Brightness on screen</text>
				<text x={width - MARGIN.right} y={HEIGHT - 8} text-anchor="end" class="fill-ctp-subtext0"
					>Accumulated light</text
				>
				<line x1={x(probe)} x2={x(probe)} y1={MARGIN.top} y2={y(0)} class="stroke-ctp-overlay0" />
				{#each curves as { apply, stroke, dot }}
					<path
						d={line(apply)}
						fill="none"
						class={stroke}
						stroke-width="2"
						stroke-linejoin="round"
					/>
					<circle
						cx={x(probe)}
						cy={y(apply(probe))}
						r="5"
						class="{dot} stroke-ctp-mantle"
						stroke-width="2"
					/>
				{/each}
			</svg>
		{/if}
	</div>
	<div class="flex flex-col gap-3 text-sm text-ctp-subtext0">
		{#each curves as { name, apply }}
			<div>
				<span>{name}</span>
				<div class="mt-1 flex gap-0.5 overflow-hidden rounded" aria-hidden="true">
					{#each CROSSINGS as lines}
						<span class="h-8 flex-1" style="background: {swatch(lines, apply)}" />
					{/each}
				</div>
			</div>
		{/each}
		<div class="flex gap-0.5 text-xs" aria-hidden="true">
			{#each CROSSINGS as lines}<span class="flex-1 text-center">{lines}</span>{/each}
		</div>
	</div>
</Figure>
