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

<header class="header wrap">
	<a class="header__logo" href={home} aria-label="{site.name} — на главную"><Logo /></a>
	<nav class="header__nav" aria-label="Разделы">
		{#each nav as n (n.href)}
			<a href={n.href}>{n.label}</a>
		{/each}
	</nav>
	<a class="header__phone num" href={site.phoneHref}>{site.phone}</a>
</header>

<main id="main">
	{@render children()}
</main>

<footer class="footer on-dark" id="kontakty">
	<div class="wrap footer__grid">
		<div>
			<h2>Контакты</h2>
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
	<div class="wrap footer__bottom">
		<div class="footer__logo"><Logo label={site.name} /></div>
		<p>© 2026 {site.name}. Мебель лофт на заказ, {site.city}.</p>
	</div>
</footer>

<style>
	.skip {
		position: absolute;
		left: 12px;
		top: -80px;
		z-index: 20;
		padding: 12px 16px;
		background: var(--color-text);
		color: var(--color-bg);
	}
	.skip:focus {
		top: 12px;
	}

	.header {
		display: flex;
		align-items: center;
		gap: 24px;
		padding-block: 18px;
	}
	.header__logo {
		flex-shrink: 0;
		width: 104px;
		color: var(--color-text);
	}
	.header__nav {
		display: none;
		gap: 4px 26px;
		margin-inline-start: auto;
	}
	.header__nav a,
	.header__phone {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
		text-decoration: none;
	}
	.header__phone {
		margin-inline-start: auto;
		font-weight: 600;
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
	@media (min-width: 900px) {
		.header__logo {
			width: 128px;
		}
		.header__nav {
			display: flex;
		}
		.header__phone {
			margin-inline-start: 12px;
		}
	}

	.footer {
		background: #000;
		color: var(--color-on-dark);
		padding-block: clamp(48px, 7vw, 88px) calc(28px + env(safe-area-inset-bottom));
	}
	.footer__grid {
		display: grid;
		gap: 40px;
		grid-template-columns: minmax(0, 1fr);
	}
	@media (min-width: 860px) {
		.footer__grid {
			grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
			gap: 64px;
		}
	}
	.footer h2 {
		font-size: clamp(2.1rem, 5.4vw, 3.4rem);
		color: var(--color-accent);
	}
	.footer__contacts {
		margin-top: 24px;
		border-top: 1px solid #4a4a4a;
	}
	.footer__contacts li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 2px 20px;
		min-height: 56px;
		padding: 4px 0;
		border-bottom: 1px solid #4a4a4a;
	}
	.footer__contacts span {
		color: var(--color-on-dark-muted);
	}
	.footer__contacts a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.footer__contacts a,
	.footer__contacts b {
		font-size: 1.2rem;
		font-weight: 600;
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
		max-width: 38ch;
		margin-bottom: 24px;
		font-size: 1.15rem;
	}
	.footer__bottom {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 20px;
		margin-top: clamp(48px, 7vw, 88px);
		color: var(--color-on-dark-muted);
		font-size: 0.94rem;
	}
	.footer__logo {
		width: min(260px, 60vw);
		color: var(--color-on-dark);
	}
</style>
