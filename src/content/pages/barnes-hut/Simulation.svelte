<script lang="ts">
	import { onMount } from 'svelte';

	onMount(() => {
		// Threads need headers that only a full page load of this page receives
		const [entry] = performance.getEntriesByType('navigation');
		const loadedHere = entry && new URL(entry.name).pathname === location.pathname;
		if (!window.crossOriginIsolated && !loadedHere) location.reload();
	});
</script>

<iframe
	src="/files/barnes-hut/barnes-hut.html"
	title="Barnes-Hut WASM simulation"
	class="mx-auto block h-[800px] w-full max-w-4xl rounded-md shadow-md shadow-ctp-crust"
/>
