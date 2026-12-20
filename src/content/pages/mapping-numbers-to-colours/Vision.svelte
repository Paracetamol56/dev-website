<script lang="ts">
	import Choices from './Choices.svelte';
	import FieldImage from './FieldImage.svelte';
	import Figure from './Figure.svelte';
	import { VISIONS, VISION_MAPS } from './color';
	import { HILL_AND_HOLLOW } from './draw';

	let name = 'Red-green';

	$: views = VISIONS.map(([vision, see]) => ({
		vision,
		map: (t: number) => see(VISION_MAPS[name](t))
	}));
</script>

<Figure
	caption="The same image, as simulated for nine kinds of vision. The cataract view is only a rough approximation."
>
	<Choices label="Colour map" options={Object.keys(VISION_MAPS)} bind:value={name} />
	<div class="grid grid-cols-2 items-end gap-4 text-sm text-ctp-subtext0 md:grid-cols-3">
		{#each views as { vision, map } (vision)}
			<div class="flex flex-col gap-1">
				<span>{vision}</span>
				<FieldImage field={HILL_AND_HOLLOW} {map} label="{name}, seen with: {vision}" />
			</div>
		{/each}
	</div>
</Figure>
