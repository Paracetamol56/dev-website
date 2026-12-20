<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import { Tone } from '$lib/components/ui/styles';
	import { TextSize } from '$lib/components/ui/typography';
	import * as d3 from 'd3';
	import Figure from './Figure.svelte';
	import { BITS, GRID, buildTree, randomStars, region, type TreeNode } from './radixTree';

	const COUNT = 12;
	const SIZE = 400;
	const CELL = SIZE / GRID;
	const TREE_HEIGHT = 250;
	const CODE_TOP = TREE_HEIGHT + 34;

	const random = d3.randomLcg(0.3);
	const column = d3.scalePoint(d3.range(COUNT), [0, SIZE]).padding(0.5);
	const level = d3.scaleLinear([0, BITS], [16, TREE_HEIGHT]);

	interface Placed {
		node: TreeNode;
		x: number;
		y: number;
		children: Placed[];
	}

	function place(node: TreeNode): Placed {
		const children = node.children.map(place);
		const x = children.length ? d3.mean(children, (child) => child.x)! : column(node.first)!;
		return { node, x, y: level(node.prefix.length), children };
	}
	const flatten = (placed: Placed): Placed[] => [placed, ...placed.children.flatMap(flatten)];

	let stars = randomStars(COUNT, random);
	let hovered: TreeNode | null = null;

	$: placed = flatten(place(buildTree(stars)));
	$: example = placed.find(({ node }) => node.prefix.length >= 2 && node.last - node.first >= 2);
	$: active = hovered ?? (example ?? placed[0]).node;
	$: cell = region(active);
	$: count = active.last - active.first + 1;
	$: isActive = (i: number) => i >= active.first && i <= active.last;
	$: isInside = ({ first, last }: TreeNode) => first >= active.first && last <= active.last;
	$: path = d3.line(
		(star: (typeof stars)[number]) => star.x * CELL,
		(star) => star.y * CELL
	)(stars);

	function renew() {
		hovered = null;
		stars = randomStars(COUNT, random);
	}
</script>

<Figure>
	<div class="grid gap-6 md:grid-cols-2">
		<svg
			viewBox="0 0 {SIZE} {SIZE}"
			class="w-full rounded bg-ctp-crust"
			role="img"
			aria-label="Stars in a grid, joined in the order of their codes"
		>
			{#each d3.range(1, GRID) as i}
				<path
					d="M{i * CELL},0v{SIZE}M0,{i * CELL}h{SIZE}"
					class="stroke-ctp-surface1"
					stroke-width={i % 4 === 0 ? 2 : i % 2 === 0 ? 1 : 0.4}
				/>
			{/each}
			<rect
				x={cell.x * CELL}
				y={cell.y * CELL}
				width={cell.width * CELL}
				height={cell.height * CELL}
				class="fill-ctp-peach stroke-ctp-peach"
				fill-opacity="0.12"
				stroke-width="2"
			/>
			<path d={path} class="fill-none stroke-ctp-mauve" stroke-width="1.5" stroke-opacity="0.6" />
			{#each stars as star, i}
				<circle
					cx={star.x * CELL}
					cy={star.y * CELL}
					r="5"
					class={isActive(i) ? 'fill-ctp-peach' : 'fill-ctp-text'}
				/>
			{/each}
		</svg>
		<svg
			viewBox="0 0 {SIZE} {SIZE}"
			class="w-full"
			role="img"
			aria-label="The sorted codes, and the tree made by the bits that they share"
		>
			{#each placed as { node, x, y, children }}
				{#each children as child}
					<path
						d="M{x},{y}H{child.x}V{child.y}"
						class="fill-none {isInside(node) ? 'stroke-ctp-peach' : 'stroke-ctp-surface2'}"
						stroke-width="1.5"
					/>
				{/each}
			{/each}
			{#each placed as { node, x, y, children }}
				<rect
					x={x - 5}
					y={y - 5}
					width="10"
					height="10"
					rx={children.length ? 1 : 5}
					class={isInside(node)
						? 'fill-ctp-peach'
						: children.length
						? 'fill-ctp-mauve'
						: 'fill-ctp-text'}
				/>
				<circle
					cx={x}
					cy={y}
					r="14"
					fill="transparent"
					role="presentation"
					on:pointerenter={() => (hovered = node)}
				/>
			{/each}
			{#each stars as star, i}
				{#each star.code as bit, b}
					<text
						x={column(i)}
						y={CODE_TOP + b * 20}
						text-anchor="middle"
						class="font-mono text-base {isActive(i) && b < active.prefix.length
							? 'fill-ctp-peach font-bold'
							: 'fill-ctp-overlay1'}">{bit}</text
					>
				{/each}
			{/each}
		</svg>
	</div>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<span class="text-sm text-ctp-subtext0">
			{#if count === 1}
				The code of one star: <strong class="font-mono text-ctp-peach">{active.prefix}</strong>
			{:else if active.prefix}
				These {count} stars all start with
				<strong class="font-mono text-ctp-peach">{active.prefix}</strong>
			{:else}
				The root: all {count} stars
			{/if}
		</span>
		<Button size={TextSize.Sm} tone={Tone.Neutral} on:click={renew}>New stars</Button>
	</div>
</Figure>
