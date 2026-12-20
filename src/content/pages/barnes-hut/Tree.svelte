<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import { Tone } from '$lib/components/ui/styles';
	import { TextSize } from '$lib/components/ui/typography';
	import * as d3 from 'd3';
	import type { Point } from './utils';

	interface Cell extends Point {
		size: number;
		points: Point[];
		children: Cell[];
	}

	const SIZE = 400;
	const MARGIN = 16;
	const MAX_DEPTH = 8;

	const random = d3.randomLcg(0.42);
	const spread = d3.randomNormal.source(random)(0.45, 0.17);
	const randomPoint = (): Point => {
		const [x, y] = random() < 0.7 ? [spread(), spread()] : [random(), random()];
		return x >= 0 && x < 1 && y >= 0 && y < 1 ? { x: x * SIZE, y: y * SIZE } : randomPoint();
	};
	const randomPoints = (count: number) => Array.from({ length: count }, randomPoint);

	function split(x: number, y: number, size: number, points: Point[], depth = 0): Cell {
		const half = size / 2;
		const corners =
			points.length > 1 && depth < MAX_DEPTH ? d3.cross([x, x + half], [y, y + half]) : [];
		const children = corners
			.map(([left, top]) => {
				const inside = points.filter(
					(point) =>
						point.x >= left && point.x < left + half && point.y >= top && point.y < top + half
				);
				return split(left, top, half, inside, depth + 1);
			})
			.filter((child) => child.points.length);
		return { x, y, size, points, children };
	}

	const layout = d3.tree<Cell>().size([SIZE - 2 * MARGIN, SIZE - 2 * MARGIN]);
	type TreeNode = d3.HierarchyPointNode<Cell>;

	function findNode(node: TreeNode, { x, y }: Point): TreeNode {
		const child = node.children?.find(
			({ data }) => x >= data.x && x < data.x + data.size && y >= data.y && y < data.y + data.size
		);
		return child ? findNode(child, { x, y }) : node;
	}

	let points = randomPoints(24);
	let pointer: Point | null = null;
	let hovered: TreeNode | null = null;

	$: root = layout(d3.hierarchy(split(0, 0, SIZE, points)));
	$: nodes = root.descendants();
	$: radius = Math.min(5, Math.max(2, 130 / root.leaves().length));
	$: active = hovered ?? (pointer && findNode(root, pointer));
	$: branch = new Set(active?.ancestors());
	$: selected = new Set(active?.data.points);

	const link = d3
		.linkVertical<d3.HierarchyPointLink<Cell>, TreeNode>()
		.x((node) => node.x)
		.y((node) => node.y);

	function position(event: MouseEvent): Point {
		const [x, y] = d3.pointer(event);
		const inside = (value: number) => Math.min(Math.max(value, 0), SIZE - 0.01);
		return { x: inside(x), y: inside(y) };
	}

	function update(next: Point[]) {
		hovered = null;
		points = next;
	}
</script>

<figure class="mx-auto my-8 max-w-4xl">
	<div class="flex flex-col gap-4 rounded-md bg-ctp-mantle p-4 shadow-md shadow-ctp-crust sm:p-6">
		<div class="grid gap-6 md:grid-cols-2">
			<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_noninteractive_element_interactions -->
			<svg
				viewBox="0 0 {SIZE} {SIZE}"
				class="w-full cursor-crosshair rounded bg-ctp-crust"
				role="img"
				aria-label="Points in a square, divided until each part holds a single point"
				on:click={(event) => update([...points, position(event)])}
				on:pointermove={(event) => (pointer = position(event))}
				on:pointerleave={() => (pointer = null)}
			>
				{#each nodes as node}
					{@const { x, y, size } = node.data}
					<rect {x} {y} width={size} height={size} class="fill-ctp-mauve" fill-opacity="0.07" />
				{/each}
				{#each nodes.filter((node) => node.children) as { data: { x, y, size } }}
					<path
						d="M{x + size / 2},{y}v{size}M{x},{y + size / 2}h{size}"
						class="stroke-ctp-mauve"
						stroke-opacity="0.5"
					/>
				{/each}
				{#each [...branch] as { data: { x, y, size } }}
					<rect
						{x}
						{y}
						width={size}
						height={size}
						class="fill-none stroke-ctp-peach"
						stroke-width="2"
					/>
				{/each}
				{#each points as point}
					<circle
						cx={point.x}
						cy={point.y}
						r="3"
						class={selected.has(point) ? 'fill-ctp-peach' : 'fill-ctp-text'}
					/>
				{/each}
			</svg>
			<svg
				viewBox="{-MARGIN} {-MARGIN} {SIZE} {SIZE}"
				class="w-full"
				role="img"
				aria-label="The same squares as a tree, from the whole space down to each point"
			>
				{#each root.links() as edge}
					{@const highlighted = branch.has(edge.target)}
					<path
						d={link(edge)}
						class="fill-none {highlighted ? 'stroke-ctp-peach' : 'stroke-ctp-surface2'}"
						stroke-width={highlighted ? 2 : 1}
					/>
				{/each}
				{#each nodes as node}
					{@const color = branch.has(node)
						? 'fill-ctp-peach'
						: node.children
						? 'fill-ctp-mauve'
						: 'fill-ctp-text'}
					<rect
						x={node.x - radius}
						y={node.y - radius}
						width={2 * radius}
						height={2 * radius}
						rx={node.children ? 1 : radius}
						class={color}
					/>
					<circle
						cx={node.x}
						cy={node.y}
						r={radius + 5}
						fill="transparent"
						role="presentation"
						on:pointerenter={() => (hovered = node)}
						on:pointerleave={() => (hovered = null)}
					/>
				{/each}
			</svg>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<Button size={TextSize.Sm} on:click={() => update([...points, ...randomPoints(10)])}>
				Add 10 points
			</Button>
			<Button size={TextSize.Sm} tone={Tone.Neutral} on:click={() => update([])}>Clear</Button>
			<span class="ml-auto text-sm text-ctp-subtext0">
				{points.length}
				{points.length === 1 ? 'point' : 'points'}, {root.height + 1}
				{root.height ? 'levels' : 'level'}
			</span>
		</div>
	</div>
</figure>
