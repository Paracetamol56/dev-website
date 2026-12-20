<script lang="ts">
	export let caption = '';
</script>

<figure class="mx-auto my-8 max-w-4xl">
	<div class="flex flex-col gap-4 rounded-md bg-ctp-mantle p-4 shadow-md shadow-ctp-crust sm:p-6">
		<slot />
	</div>
	{#if caption}
		<figcaption class="mt-3 text-center text-sm text-ctp-subtext0">{caption}</figcaption>
	{/if}
</figure>
