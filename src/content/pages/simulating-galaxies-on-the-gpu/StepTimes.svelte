<script lang="ts">
	import * as d3 from 'd3';
	import Figure from './Figure.svelte';
	import { COUNTS, SERIES } from './measurements';

	const HEIGHT = 360;
	const MARGIN = { top: 28, right: 16, bottom: 44, left: 56 };
	const FRAME = 1000 / 60;

	let width = 0;
	let probe = COUNTS.indexOf(500000);

	$: x = d3.scaleLog([1000, 5000000], [MARGIN.left, width - MARGIN.right]);
	const y = d3.scaleLog([0.05, 1000], [HEIGHT - MARGIN.bottom, MARGIN.top]);

	$: line = d3.line<number>(
		(_, i) => x(COUNTS[i]),
		(time) => y(time)
	);

	const formatTime = (time: number) =>
		time >= 1000 ? `${time / 1000} s` : `${d3.format(time < 10 ? '.2~r' : '.0f')(time)} ms`;

	function move(event: PointerEvent) {
		const [px] = d3.pointer(event);
		probe = d3.leastIndex(COUNTS, (count) => Math.abs(x(count) - px)) ?? probe;
	}
</script>

<Figure
	caption="Time for one step of the simulation, with theta at 0.7, on a Core i5-9600K and a GeForce GTX 1660 Ti. Both scales are logarithmic."
>
	<div class="text-sm">
		<p class="content-ignore mb-2 font-semibold">{d3.format(',')(COUNTS[probe])} stars</p>
		<div class="grid gap-x-8 gap-y-1 sm:grid-cols-2">
			{#each SERIES as { name, stroke, dash, times }}
				<div class="flex items-center gap-2">
					<svg width="28" height="8" aria-hidden="true">
						<path d="M0,4H28" class={stroke} stroke-width="2.5" stroke-dasharray={dash} />
					</svg>
					<span>{name}</span>
					<span class="ml-auto tabular-nums text-ctp-subtext0">
						{times[probe] ? formatTime(times[probe]) : 'not measured'}
					</span>
				</div>
			{/each}
		</div>
	</div>
	<div bind:clientWidth={width} style="height: {HEIGHT}px">
		{#if width}
			<svg
				{width}
				height={HEIGHT}
				class="block text-xs"
				style="touch-action: pan-y"
				role="img"
				aria-label="Time per step by number of stars. The GPU tree is the fastest from 5,000 stars, and about 70 times faster than the CPU tree at 500,000 stars"
				on:pointermove={move}
			>
				{#each [0.1, 1, 10, 100, 1000] as tick}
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
						class="fill-ctp-subtext0">{formatTime(tick)}</text
					>
				{/each}
				{#each [1000, 10000, 100000, 1000000] as tick}
					<text
						x={x(tick)}
						y={HEIGHT - MARGIN.bottom + 18}
						text-anchor="middle"
						class="fill-ctp-subtext0">{d3.format(',')(tick)}</text
					>
				{/each}
				<text x={width - MARGIN.right} y={HEIGHT - 6} text-anchor="end" class="fill-ctp-subtext0"
					>Stars</text
				>
				<line
					x1={MARGIN.left}
					x2={width - MARGIN.right}
					y1={y(FRAME)}
					y2={y(FRAME)}
					class="stroke-ctp-subtext0"
					stroke-dasharray="1 3"
				/>
				<text x={MARGIN.left + 4} y={y(FRAME) - 6} class="fill-ctp-subtext0">60 steps/s</text>
				<line
					x1={x(COUNTS[probe])}
					x2={x(COUNTS[probe])}
					y1={MARGIN.top}
					y2={HEIGHT - MARGIN.bottom}
					class="stroke-ctp-overlay0"
				/>
				{#each SERIES as { stroke, dash, times }}
					<path
						d={line(times)}
						class="fill-none {stroke}"
						stroke-width="2.5"
						stroke-linejoin="round"
						stroke-dasharray={dash}
					/>
					{#if times[probe]}
						<circle
							cx={x(COUNTS[probe])}
							cy={y(times[probe])}
							r="4.5"
							class="fill-ctp-mantle {stroke}"
							stroke-width="2.5"
						/>
					{/if}
				{/each}
			</svg>
		{/if}
	</div>
</Figure>
