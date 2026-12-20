<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Slider from '$lib/components/ui/Slider.svelte';
	import { TextSize } from '$lib/components/ui/typography';
	import * as d3 from 'd3';
	import { writable } from 'svelte/store';
	import FieldImage from './FieldImage.svelte';
	import Figure from './Figure.svelte';
	import SolidCanvas from './SolidCanvas.svelte';
	import { fit, greenBlind, grey, toHex, type ColorMap } from './color';
	import { HILLS, SCALE } from './draw';

	const start = writable([0.25]);
	const end = writable([0.94]);
	const hue = writable([290]);
	const rotation = writable([120]);
	const chroma = writable([0.15]);

	const degrees = (value: number) => `${value}°`;
	let copied = false;

	let map: ColorMap;
	$: map = (t) =>
		fit([$start[0] + ($end[0] - $start[0]) * t, $chroma[0], $hue[0] + $rotation[0] * t]);
	let seen: ColorMap;
	$: seen = (t) => greenBlind(map(t));
	let lightness: ColorMap;
	$: lightness = (t) => grey(map(t));
	$: colors = d3.range(9).map((i) => toHex(map(i / 8)));

	async function copy() {
		await navigator.clipboard.writeText(colors.join(', '));
		copied = true;
		setTimeout(() => (copied = false), 1800);
	}
</script>

<Figure caption="Keep the lightness strip smooth, and the rest is a matter of taste.">
	<div class="flex flex-wrap gap-x-10 gap-y-4">
		<Slider label="Start lightness" min={0} max={1} step={0.01} value={start} />
		<Slider label="End lightness" min={0} max={1} step={0.01} value={end} />
		<Slider label="Start hue" min={0} max={360} value={hue} format={degrees} />
		<Slider label="Hue rotation" min={-360} max={360} step={5} value={rotation} format={degrees} />
		<Slider label="Chroma" min={0} max={0.3} step={0.005} value={chroma} />
	</div>
	<div class="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 text-sm">
		<span>Your map</span>
		<FieldImage field={SCALE} {map} class="h-9" label="Your colour map" />
		<span class="text-ctp-subtext0">Lightness</span>
		<FieldImage field={SCALE} map={lightness} class="h-9" label="Lightness of your map" />
		<span class="text-ctp-subtext0">Green-blind</span>
		<FieldImage field={SCALE} map={seen} class="h-9" label="Your map for a green-blind reader" />
	</div>
	<div class="grid gap-4 text-sm text-ctp-subtext0 sm:grid-cols-2">
		<div class="flex flex-col gap-1">
			<span>Its path in OKLab</span>
			<SolidCanvas {map} label="Your map, drawn as a path through the OKLab solid" />
		</div>
		<div class="flex flex-col gap-1">
			<span>Normal vision</span>
			<FieldImage field={HILLS} {map} label="Smooth hills drawn with your map" />
			<span class="mt-2">Green-blind</span>
			<FieldImage field={HILLS} map={seen} label="The same hills for a green-blind reader" />
		</div>
	</div>
	<div class="flex flex-wrap items-center justify-between gap-4">
		<code class="font-mono text-sm">{colors.join(', ')}</code>
		<Button size={TextSize.Sm} on:click={copy}>{copied ? 'Copied' : 'Copy the colours'}</Button>
	</div>
</Figure>
