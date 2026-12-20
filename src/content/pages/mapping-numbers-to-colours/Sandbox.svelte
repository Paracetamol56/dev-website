<script lang="ts">
	import Switch from '$lib/components/ui/Switch.svelte';
	import { writable } from 'svelte/store';
	import Choices from './Choices.svelte';
	import FieldImage from './FieldImage.svelte';
	import Figure from './Figure.svelte';
	import { MAPS, grey, type ColorMap } from './color';
	import { HILLS, SCALE } from './draw';

	const onlyLightness = writable(false);
	let name = 'Jet';

	let map: ColorMap;
	$: map = $onlyLightness ? (t) => grey(MAPS[name](t)) : MAPS[name];
</script>

<Figure caption="The data is made up and never changes, only the colour map does.">
	<div class="flex flex-wrap items-end gap-x-10 gap-y-4">
		<Choices label="Colour map" options={Object.keys(MAPS)} bind:value={name} />
		<Switch name="sandbox-lightness" label="Show only the lightness" checked={onlyLightness} />
	</div>
	<FieldImage field={HILLS} {map} label="Smooth hills drawn with the {name} colour map" />
	<div class="text-sm text-ctp-subtext0">
		<FieldImage field={SCALE} {map} class="h-4" label="Scale of the map, from low to high" />
		<div class="mt-1 flex justify-between"><span>low</span><span>high</span></div>
	</div>
</Figure>
