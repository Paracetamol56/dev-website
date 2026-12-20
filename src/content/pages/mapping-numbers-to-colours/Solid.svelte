<script lang="ts">
	import Choices from './Choices.svelte';
	import Figure from './Figure.svelte';
	import SolidCanvas from './SolidCanvas.svelte';
	import { PATHS } from './color';
	import { SPACES } from './solid';

	let space = 'OKLab';
	let path = 'Viridis';
</script>

<Figure
	caption="Every colour a screen can show, stacked from dark to light as each space sees it. Drag to turn."
>
	<Choices label="Colour space" options={Object.keys(SPACES)} bind:value={space} />
	<Choices label="Path" options={Object.keys(PATHS)} bind:value={path} />
	<SolidCanvas
		map={PATHS[path]}
		{space}
		label="The {path} colour map, drawn as a path through the {space} solid"
	/>
</Figure>
