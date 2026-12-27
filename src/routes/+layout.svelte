<script lang="ts">
	import '@fontsource-variable/sofia-sans/wght.css';
	import '@fontsource-variable/sofia-sans-condensed/wght.css';
	import './layout.css';
	// Кириллические файлы шрифтов предзагружаем: иначе текст первого экрана перескакивает при подмене шрифта
	import sansCyr from '@fontsource-variable/sofia-sans/files/sofia-sans-cyrillic-wght-normal.woff2?url';
	import condCyr from '@fontsource-variable/sofia-sans-condensed/files/sofia-sans-condensed-cyrillic-wght-normal.woff2?url';
	import Logo from '#lib/components/Logo.svelte';
	import { site } from '#lib/site.js';
	import { asset, resolve } from '$app/paths';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const home = resolve('/');
	let menu = $state<HTMLDetailsElement>();
	const closeMenu = () => {
		if (menu) menu.open = false;
	};

	const nav = [
		{ href: home + '#izdeliya', label: 'Изделия' },
		{ href: home + '#raschet', label: 'Расчёт' },
		{ href: home + '#materialy', label: 'Материалы' },
		{ href: home + '#zakaz', label: 'Как заказать' },
		{ href: home + '#kontakty', label: 'Контакты' }
	];
</script>

<svelte:head>
	<link rel="icon" href={asset('favicon.svg')} type="image/svg+xml" />
	<link rel="preload" as="font" type="font/woff2" href={condCyr} crossorigin="anonymous" />
	<link rel="preload" as="font" type="font/woff2" href={sansCyr} crossorigin="anonymous" />
</svelte:head>

<a class="skip" href="#main">К содержанию</a>

<header class="header on-dark">
	<a class="header__logo" href={home} aria-label="{site.name} — на главную"><Logo /></a>
	<nav class="header__nav" aria-label="Разделы">
		{#each nav as n (n.href)}
			<a href={n.href}>{n.label}</a>
		{/each}
	</nav>
	<a class="header__phone num" href={site.phoneHref}>{site.phone}</a>
	<details class="menu" bind:this={menu}>
		<summary>Меню</summary>
		<nav aria-label="Разделы">
			{#each nav as n (n.href)}
				<a href={n.href} onclick={closeMenu}>{n.label}</a>
			{/each}
			<a class="num" href={site.phoneHref}>{site.phone}</a>
		</nav>
	</details>
</header>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape' && menu?.open) {
			closeMenu();
			menu.querySelector('summary')?.focus();
		}
	}}
/>

<main id="main">
	{@render children()}
</main>

<div class="beam" aria-hidden="true"></div>
<footer class="footer on-dark" id="kontakty">
	<div class="footer__grid">
		<div>
			<h2 class="sign">Контакты</h2>
			<ul class="footer__contacts">
				<li><span>Телефон</span><a class="num" href={site.phoneHref}>{site.phone}</a></li>
				<li><span>Телеграм</span><a href="https://t.me/{site.telegram}" rel="noopener">@{site.telegram}</a></li>
				<li><span>Почта</span><a href="mailto:{site.email}">{site.email}</a></li>
				<li><span>Самовывоз</span><b>{site.city}, {site.pickup}</b></li>
			</ul>
		</div>
		<div class="footer__side">
			<p>Пришлите фото или эскиз в Телеграм — ответим, во сколько обойдётся и из чего лучше сделать.</p>
			<a class="btn" href="{home}#raschet">Рассчитать стоимость</a>
		</div>
	</div>
	<div class="footer__logo"><Logo label={site.name} /></div>
	<p class="footer__copy">© 2026 {site.name}. Мебель лофт на заказ, {site.city}.</p>
</footer>

<style>
	.skip {
		position: absolute;
		left: 12px;
		top: -80px;
		z-index: 20;
		padding: 12px 16px;
		background: var(--color-text);
		color: var(--color-on-dark);
	}
	.skip:focus {
		top: 12px;
	}

	/* Шапка лежит прямо на кирпичной стене первого экрана */
	.header {
		position: absolute;
		inset: 0 0 auto;
		z-index: 10;
		display: flex;
		align-items: center;
		gap: 24px;
		padding: 18px var(--inset);
		color: var(--color-paint);
	}
	.header__logo {
		flex-shrink: 0;
		width: 104px;
		color: inherit;
	}
	.header__nav {
		display: none;
		gap: 4px 28px;
		margin-inline-start: auto;
	}
	.header__nav a,
	.header__phone {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
		font-weight: 600;
		text-decoration: none;
	}
	.header__phone {
		display: none;
		margin-inline-start: 8px;
		white-space: nowrap;
	}
	@media (hover: hover) {
		.header__nav a:hover,
		.header__phone:hover {
			text-decoration: underline;
			text-decoration-thickness: 2px;
			text-underline-offset: 0.3em;
		}
	}

	.menu {
		position: relative;
		margin-inline-start: auto;
	}
	.menu summary {
		display: flex;
		align-items: center;
		min-height: 44px;
		padding: 6px 18px;
		background: var(--color-dark-2);
		font-family: var(--font-display);
		font-weight: 800;
		font-size: 1.15rem;
		text-transform: uppercase;
		list-style: none;
		cursor: pointer;
		user-select: none;
		-webkit-user-select: none;
	}
	.menu summary::-webkit-details-marker {
		display: none;
	}
	.menu nav {
		position: absolute;
		top: 100%;
		right: 0;
		width: min(300px, calc(100cqw - 2 * var(--gutter)));
		padding: 6px 20px 12px;
		background: var(--color-dark-2);
	}
	.menu nav a {
		display: flex;
		align-items: center;
		min-height: 50px;
		border-bottom: 1px solid var(--color-steel-line-soft);
		color: var(--color-on-dark);
		font-size: 1.1rem;
		font-weight: 600;
		text-decoration: none;
	}
	.menu nav a:last-child {
		border-bottom: 0;
		color: var(--color-accent);
	}
	@media (min-width: 900px) {
		.header__logo {
			width: 128px;
		}
		.header__nav {
			display: flex;
		}
		.header__phone {
			display: inline-flex;
		}
		.menu {
			display: none;
		}
	}

	/* Подвал: та же кирпичная стена, но ночью */
	.footer {
		background:
			linear-gradient(rgb(20 14 12 / 0.38), rgb(20 14 12 / 0.62)),
			var(--color-brick) url('../lib/assets/tex/brick.webp') center top / 1100px auto;
		color: var(--color-paint);
		padding: clamp(56px, 8vw, 112px) var(--inset) calc(28px + env(safe-area-inset-bottom));
	}
	.footer__grid {
		display: grid;
		gap: 40px;
		grid-template-columns: minmax(0, 1fr);
	}
	@media (min-width: 860px) {
		.footer__grid {
			grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
			gap: 80px;
		}
	}
	.footer__contacts {
		margin-top: 32px;
		border-top: 2px solid var(--color-paint);
	}
	.footer__contacts li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 2px 20px;
		min-height: 60px;
		padding: 6px 0;
		border-bottom: 1px solid rgb(243 238 228 / 0.4);
	}
	.footer__contacts a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.footer__contacts a,
	.footer__contacts b {
		font-size: 1.25rem;
		font-weight: 700;
		color: inherit;
		text-decoration: none;
	}
	@media (hover: hover) {
		.footer__contacts a:hover {
			color: var(--color-accent);
		}
	}
	.footer__side {
		align-self: end;
	}
	.footer__side p {
		max-width: 36ch;
		margin-bottom: 24px;
		font-size: 1.2rem;
	}
	/* Логотип краской во всю стену: сквозь него видны швы кирпича */
	.footer__logo {
		margin-top: clamp(56px, 9vw, 128px);
		color: var(--color-paint);
		mask:
			url('../lib/assets/tex/brick-worn.webp') center top / 1100px auto luminance,
			linear-gradient(#555, #555) luminance;
	}
	.footer__copy {
		margin-top: 28px;
		font-size: 0.94rem;
	}
</style>
