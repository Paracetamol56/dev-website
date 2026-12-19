<script lang="ts">
	import * as d3 from 'd3';
	import Figure from './Figure.svelte';
	import { HEADER, blurRadius, lineLight, paint } from './lens';

	type End = { name: string; depth: number; side: number; height: number };

	const HEIGHT = 260;
	const APERTURE = 0.2;
	const DEPTH_RANGE = [0.9, 3.8];

	let ends: End[] = [
		{ name: 'A', depth: 1.65, side: -0.6, height: 0.3 },
		{ name: 'B', depth: 3.4, side: 0.75, height: -0.45 }
	];
	let topWidth = 0;
	let screenWidth = 0;
	let canvas: HTMLCanvasElement;

	$: unit = (topWidth - 30) / 4;
	$: depthX = d3
		.scaleLinear()
		.domain([0, 4])
		.range([20, topWidth - 10]);
	$: sideY = (side: number) => HEIGHT / 2 + side * unit;

	$: focal = 0.75 * screenWidth;
	$: projected = ends.map((end) => ({
		...end,
		x: screenWidth / 2 + (end.side / end.depth) * focal,
		y: HEIGHT / 2 - (end.height / end.depth) * focal,
		radius: Math.max(blurRadius(end.depth, HEADER.focus, APERTURE, focal), 0.9)
	}));
	$: [a, b] = projected;
	$: length = Math.max(Math.hypot(b.x - a.x, b.y - a.y), 1e-3);
	$: along = [(b.x - a.x) / length, (b.y - a.y) / length];
	$: corner = (end: typeof a, forward: number, across: number) => [
		end.x + (along[0] * forward - along[1] * across) * end.radius,
		end.y + (along[1] * forward + along[0] * across) * end.radius
	];
	$: corners = [corner(a, -1, -1), corner(b, 1, -1), corner(b, 1, 1), corner(a, -1, 1)];

	$: if (canvas && screenWidth) {
		paint(canvas, screenWidth, HEIGHT, (px, py) => {
			const x = (px - a.x) * along[0] + (py - a.y) * along[1];
			const y = (py - a.y) * along[0] - (px - a.x) * along[1];
			const t = (x + a.radius) / (length + a.radius + b.radius);
			if (t < 0 || t > 1) return 0;
			const radius = a.radius + (b.radius - a.radius) * t;
			const depth = a.depth + (b.depth - a.depth) * t;
			return Math.abs(y) < radius ? 3 * lineLight(x, y, length, radius, 8 / depth).light : 0;
		});
	}

	function place(index: number, depth: number, side: number) {
		depth = Math.min(Math.max(depth, DEPTH_RANGE[0]), DEPTH_RANGE[1]);
		const limit = Math.min(depth * 0.6, 1.2);
		ends[index] = { ...ends[index], depth, side: Math.min(Math.max(side, -limit), limit) };
	}

	function draggable(node: SVGGElement, index: number) {
		const drag = d3
			.drag<SVGGElement, unknown>()
			.container(() => node.ownerSVGElement as SVGSVGElement)
			.subject(() => ({ x: depthX(ends[index].depth), y: sideY(ends[index].side) }))
			.on('drag', (event) => place(index, depthX.invert(event.x), (event.y - HEIGHT / 2) / unit));
		d3.select(node).call(drag);
	}

	function nudge(event: KeyboardEvent, index: number) {
		const step = {
			ArrowLeft: [-0.1, 0],
			ArrowRight: [0.1, 0],
			ArrowUp: [0, -0.1],
			ArrowDown: [0, 0.1]
		}[event.key];
		if (!step) return;
		event.preventDefault();
		place(index, ends[index].depth + step[0], ends[index].side + step[1]);
	}
</script>

<Figure
	caption="One line and the shape drawn around it. Drag A and B on the left, or move them with the arrow keys."
>
	<div class="grid gap-4 text-sm text-ctp-subtext0 md:grid-cols-2">
		<div class="flex min-w-0 flex-col gap-2">
			<span>Seen from above</span>
			<div bind:clientWidth={topWidth} style="height: {HEIGHT}px">
				{#if topWidth}
					<svg width={topWidth} height={HEIGHT} class="block rounded bg-ctp-crust text-xs">
						<path
							d="M{depthX(4)},{sideY(-8 / 3)}L{depthX(0)},{sideY(0)}L{depthX(4)},{sideY(8 / 3)}"
							class="fill-ctp-surface0 stroke-ctp-surface2"
							fill-opacity="0.4"
						/>
						<circle cx={depthX(0)} cy={sideY(0)} r="5" class="fill-ctp-text" />
						<text x="10" y={sideY(0) + 22} class="fill-ctp-text">camera</text>
						<line
							x1={depthX(HEADER.focus)}
							x2={depthX(HEADER.focus)}
							y1="0"
							y2={HEIGHT}
							class="stroke-ctp-subtext0"
							stroke-width="1.5"
							stroke-dasharray="6 4"
						/>
						<text x={depthX(HEADER.focus) + 8} y="16" class="fill-ctp-text">focus</text>
						<line
							x1={depthX(ends[0].depth)}
							y1={sideY(ends[0].side)}
							x2={depthX(ends[1].depth)}
							y2={sideY(ends[1].side)}
							class="stroke-ctp-mauve"
							stroke-width="2"
						/>
						{#each ends as end, i}
							<!-- svelte-ignore a11y-no-noninteractive-tabindex -->
							<g
								use:draggable={i}
								on:keydown={(event) => nudge(event, i)}
								transform="translate({depthX(end.depth)},{sideY(end.side)})"
								class="group cursor-grab outline-none"
								style="touch-action: none"
								tabindex="0"
								role="slider"
								aria-label="End {end.name}, distance to the camera"
								aria-valuemin={DEPTH_RANGE[0]}
								aria-valuemax={DEPTH_RANGE[1]}
								aria-valuenow={+end.depth.toFixed(2)}
							>
								<circle r="20" fill="transparent" />
								<circle
									r="10"
									class="fill-ctp-mauve stroke-ctp-crust group-focus-visible:stroke-ctp-text"
									stroke-width="2"
								/>
								<text dy="0.35em" text-anchor="middle" class="select-none fill-ctp-crust font-bold"
									>{end.name}</text
								>
							</g>
						{/each}
					</svg>
				{/if}
			</div>
		</div>
		<div class="flex min-w-0 flex-col gap-2">
			<span>On screen</span>
			<div bind:clientWidth={screenWidth} class="relative" style="height: {HEIGHT}px">
				<canvas
					bind:this={canvas}
					class="absolute inset-0 h-full w-full rounded"
					aria-label="The blurred line, as drawn on screen"
				/>
				{#if screenWidth}
					<svg width={screenWidth} height={HEIGHT} class="absolute inset-0 text-xs">
						<g fill="none" stroke="#fff">
							{#each projected as end}
								<circle cx={end.x} cy={end.y} r={end.radius} stroke-opacity="0.35" />
							{/each}
							<path d="M{corners.map((c) => c.join()).join('L')}Z" stroke-opacity="0.8" />
						</g>
						{#each corners as [x, y]}
							<circle cx={x} cy={y} r="3" fill="#fff" />
						{/each}
						{#each projected as end, i}
							<text
								x={end.x + along[0] * (end.radius + 14) * (i ? 1 : -1)}
								y={end.y + along[1] * (end.radius + 14) * (i ? 1 : -1)}
								dy="0.35em"
								text-anchor="middle"
								fill="#fff"
								class="font-bold">{end.name}</text
							>
						{/each}
					</svg>
				{/if}
			</div>
		</div>
	</div>
	<p class="content-ignore text-sm text-ctp-subtext0">
		Blur radius:
		{#each projected as end, i}
			{i ? ' and ' : ''}<strong class="text-ctp-text">{end.radius.toFixed(1)} px</strong> at {end.name}{/each}.
	</p>
</Figure>
