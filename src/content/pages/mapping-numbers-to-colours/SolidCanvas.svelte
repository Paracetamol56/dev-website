<script lang="ts">
	import { onMount } from 'svelte';
	import type { ColorMap } from './color';
	import { createSolid } from './solid';

	export let map: ColorMap;
	export let space = 'OKLab';
	export let label: string;

	let canvas: HTMLCanvasElement;
	let solid: ReturnType<typeof createSolid> | undefined;

	$: solid?.setMap(map);
	$: solid?.setSpace(space);

	onMount(() => {
		const created = createSolid(canvas, map, space);
		solid = created;
		return created.destroy;
	});

	function turn(event: KeyboardEvent) {
		const angle = { ArrowLeft: -0.15, ArrowRight: 0.15 }[event.key];
		if (!angle) return;
		event.preventDefault();
		solid?.turn(angle);
	}
</script>

<canvas
	bind:this={canvas}
	on:keydown={turn}
	class="block h-[400px] w-full cursor-grab rounded bg-ctp-mantle text-ctp-text outline-none focus-visible:ring-2 focus-visible:ring-ctp-mauve active:cursor-grabbing"
	style="touch-action: pan-y"
	tabindex="0"
	aria-label="{label}. The left and right arrow keys turn it."
/>
