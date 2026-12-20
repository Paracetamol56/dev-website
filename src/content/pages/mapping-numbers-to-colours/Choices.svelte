<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import { Tone, labelClass } from '$lib/components/ui/styles';
	import { TextSize } from '$lib/components/ui/typography';

	export let label: string;
	export let options: string[];
	export let value: string;
</script>

<div role="group" aria-label={label}>
	<span class="{labelClass} mb-2">{label}</span>
	<div class="flex flex-wrap gap-2">
		{#each options as option}
			<Button
				size={TextSize.Sm}
				tone={option === value ? Tone.Accent : Tone.Neutral}
				aria-pressed={option === value}
				on:click={() => (value = option)}>{option}</Button
			>
		{/each}
	</div>
</div>
