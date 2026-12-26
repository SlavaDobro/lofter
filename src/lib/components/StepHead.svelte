<script lang="ts">
	/*
	  Заголовок раздела со «ступенькой»: линия идёт под заголовком и поднимается скруглённым переходом.
	  Приём взят из Фигмы заказчика.
	*/
	import type { Snippet } from 'svelte';
	let { id, flip = false, children }: { id?: string; flip?: boolean; children: Snippet } = $props();
</script>

<div class={["step", { flip }]}>
	<div class="step__title">
		<h2 {id}>{@render children()}</h2>
	</div>
	<svg class="step__joint" viewBox="0 0 66 68" width="66" height="68" aria-hidden="true">
		<path d="M0 67 H8 C40 67 53 52 53 22 V13 C53 5 57 1 65 1 H66" />
	</svg>
	<div class="step__rule"></div>
</div>

<style>
	.step {
		display: flex;
		align-items: flex-end;
		padding-inline-start: var(--inset);
		margin-bottom: clamp(28px, 4vw, 48px);
	}
	.step__title {
		min-height: 68px;
		display: flex;
		align-items: center;
		padding: 6px clamp(16px, 4vw, 56px) 10px 0;
		border-bottom: var(--line) solid currentColor;
		min-width: 0;
	}
	.step h2 {
		font-size: clamp(2.1rem, 5.4vw, 3.4rem);
		letter-spacing: -0.005em;
	}
	.step__joint {
		flex-shrink: 0;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		overflow: visible;
	}
	.step__rule {
		flex: 1 1 0;
		min-width: 16px;
		height: 68px;
		border-top: var(--line) solid currentColor;
	}
	.flip {
		flex-direction: row-reverse;
		padding-inline: 0 var(--inset);
	}
	.flip .step__title {
		padding-inline: clamp(16px, 4vw, 56px) 0;
	}
	.flip .step__joint {
		transform: scaleX(-1);
	}
</style>
