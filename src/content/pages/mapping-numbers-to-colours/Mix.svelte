<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Switch from '$lib/components/ui/Switch.svelte';
	import { Tone, labelClass } from '$lib/components/ui/styles';
	import { TextSize } from '$lib/components/ui/typography';
	import { writable } from 'svelte/store';
	import FieldImage from './FieldImage.svelte';
	import Figure from './Figure.svelte';
	import { MIXERS, clamp, fromHex, grey, type ColorMap, type Triple } from './color';
	import { SCALE } from './draw';

	const EXAMPLES = [
		{ label: 'Blue to white', from: '#0000ff', to: '#ffffff' },
		{ label: 'Blue to yellow', from: '#0000ff', to: '#ffff00' },
		{ label: 'Red to green', from: '#ff0000', to: '#00ff00' }
	];
	const pickerClass = 'block h-9 w-16 cursor-pointer rounded-md bg-ctp-surface0 p-1';

	const onlyLightness = writable(false);
	let { from, to } = EXAMPLES[0];

	let rows: { name: string; map: ColorMap }[];
	$: rows = Object.entries(MIXERS).map(([name, mix]) => ({
		name,
		map: (t) => {
			const color = mix(fromHex(from), fromHex(to), t).map((v) => clamp(v)) as Triple;
			return $onlyLightness ? grey(color) : color;
		}
	}));
</script>

<Figure caption="The same two ends, joined in five spaces.">
	<div class="flex flex-wrap items-end gap-x-6 gap-y-4">
		<label class={labelClass}
			>From<input type="color" bind:value={from} class={pickerClass} /></label
		>
		<label class={labelClass}>To<input type="color" bind:value={to} class={pickerClass} /></label>
		<div class="flex flex-wrap gap-2">
			{#each EXAMPLES as example}
				{@const active = example.from === from && example.to === to}
				<Button
					size={TextSize.Sm}
					tone={active ? Tone.Accent : Tone.Neutral}
					aria-pressed={active}
					on:click={() => ({ from, to } = example)}>{example.label}</Button
				>
			{/each}
		</div>
		<Switch name="mix-lightness" label="Show only the lightness" checked={onlyLightness} />
	</div>
	<div class="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 text-sm">
		{#each rows as { name, map } (name)}
			<span>{name}</span>
			<FieldImage field={SCALE} {map} class="h-9" label="Gradient in {name}" />
		{/each}
	</div>
</Figure>
