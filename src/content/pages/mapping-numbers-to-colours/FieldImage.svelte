<script lang="ts">
	import type { ColorMap } from './color';
	import { paintField, type Field } from './draw';

	export let field: Field;
	export let map: ColorMap;
	export let label: string;
	let className = '';
	export { className as class };

	let canvas: HTMLCanvasElement;

	$: if (canvas) paintField(canvas, field, map);
</script>

<canvas bind:this={canvas} class="block w-full rounded {className}" aria-label={label} />
