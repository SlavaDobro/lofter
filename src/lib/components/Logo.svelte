<script lang="ts">
	// Логотип из Фигмы заказчика. Вектор получен трассировкой снимка: оригинальный SVG нужно запросить (см. SPEC.md)
	import svg from '#lib/assets/logo-dm.svg?raw';
	let { label = '' }: { label?: string } = $props();
</script>

<span class="logo" role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : 'true'}>
	{@html svg}
</span>

<style>
	.logo {
		display: block;
		aspect-ratio: 1016 / 449;
	}
	.logo :global(svg) {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
