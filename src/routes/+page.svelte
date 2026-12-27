<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import Calculator from '#lib/components/Calculator.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import { pick } from '#lib/pick.svelte.js';
	import { PRICING, defaultSpec, priceFrom, rub, type ProductId } from '#lib/pricing.js';
	import { frameColors, site } from '#lib/site.js';

	const home = resolve('/');
	const img = (name: string) => asset(`img/${name}.webp` as Parameters<typeof asset>[0]);

	// Стол с первого экрана — тот же, что калькулятор показывает по умолчанию
	const heroSpec = defaultSpec('table');

	const products: { id: ProductId; title: string; text: string; image: string; alt: string }[] = [
		{
			id: 'bar',
			title: 'Барные стойки',
			text: 'Для кухни, кафе и бара. Длина до 4 м, внизу подножка из той же трубы.',
			image: 'cat-bar',
			alt: 'Барная стойка с дубовой столешницей на чёрном стальном каркасе и три табурета'
		},
		{
			id: 'table',
			title: 'Столы и столешницы',
			text: 'Обеденные, рабочие, переговорные. Щит из массива, слэб с живым краем или со смолой.',
			image: 'cat-table',
			alt: 'Стол со столешницей из слэба дуба на чёрных стальных опорах'
		},
		{
			id: 'shelf',
			title: 'Стеллажи',
			text: 'Открытые, во всю стену или вместо перегородки. Число полок и высоту задаёте сами.',
			image: 'cat-shelf',
			alt: 'Открытый стеллаж из чёрной стальной трубы с пятью полками из ясеня'
		},
		{
			id: 'stool',
			title: 'Барные стулья',
			text: 'Высота под вашу стойку. Сиденье деревянное или мягкое, со спинкой или без.',
			image: 'cat-stool',
			alt: 'Два барных табурета на чёрных стальных каркасах, одно сиденье обито горчичной тканью'
		},
		{
			id: 'reception',
			title: 'Стойки ресепшн',
			text: 'Для салонов, офисов и кафе. Фасад из деревянных реек, столешница из массива.',
			image: 'cat-reception',
			alt: 'Стойка ресепшн с фасадом из вертикальных дубовых реек'
		}
	];

	// Толщины и профили показываем в одном масштабе друг к другу
	const boards = [30, 40, 60];
	const tubes = Object.values(PRICING.profile).map((p) => ({ label: p.label, mm: Number.parseInt(p.label, 10) }));

	const steps = [
		{
			title: 'Расчёт',
			text: 'Считаете цену на сайте или присылаете фото и размеры в Телеграм. Заявка приходит менеджеру вместе с параметрами.'
		},
		{
			title: 'Эскиз и договор',
			text: 'Рисуем эскиз с размерами, согласуем материалы и цвет каркаса, фиксируем цену в договоре.'
		},
		{ title: 'Предоплата 50\u00A0%', text: 'После неё закупаем материал и начинаем работу.' },
		{ title: 'Изготовление', text: 'Когда изделие готово, присылаем подробный фотоотчёт.' },
		{
			title: 'Оплата и доставка',
			text: `Вы оплачиваете оставшиеся 50\u00A0% и забираете заказ: самовывоз у ${site.pickup}, Яндекс Доставка или транспортная компания в регионы.`
		}
	];

	// Грузы на кран-балке качнутся один раз, когда блок появится на экране
	let rail = $state<HTMLElement>();
	let railWidth = $state(0);
	let railScroll = $state(false);
	let arrived = $state(false);
	$effect(() => {
		if (rail && railWidth) railScroll = rail.scrollWidth > rail.clientWidth + 1;
	});
	$effect(() => {
		if (!rail) return;
		const io = new IntersectionObserver(
			([e]) => {
				if (!e.isIntersecting) return;
				arrived = true;
				io.disconnect();
			},
			{ threshold: 0.35 }
		);
		io.observe(rail);
		return () => io.disconnect();
	});

	// Грузовик ждёт за левым краем и подъезжает, когда до него долистали. Без скрипта просто стоит на месте
	let road = $state<HTMLElement>();
	let truck = $state<'parked' | 'away' | 'arriving'>('parked');
	$effect(() => {
		if (!road || road.getBoundingClientRect().top < window.innerHeight) return;
		truck = 'away';
		const io = new IntersectionObserver(
			([e]) => {
				if (!e.isIntersecting) return;
				truck = 'arriving';
				io.disconnect();
			},
			{ threshold: 0.4 }
		);
		io.observe(road);
		return () => io.disconnect();
	});

	const title = `Мебель лофт на заказ в Москве: столы, барные стойки, стеллажи | ${site.name}`;
	const description =
		'Делаем мебель в стиле лофт по вашим размерам: каркас из стальной трубы, столешницы из массива и слэбов. Предварительная цена считается на сайте.';

	const jsonLd = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'FurnitureStore',
		name: site.name,
		description,
		telephone: site.phone.replace(/[^\d+]/g, ''),
		email: site.email,
		address: { '@type': 'PostalAddress', addressLocality: site.city, addressCountry: 'RU' },
		areaServed: 'RU'
	});
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:locale" content="ru_RU" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:image" content={img('wall-1536')} />
	<link rel="preload" as="image" href={img('wall-m-900')} media="(max-width: 899.98px)" fetchpriority="high" />
	<link rel="preload" as="image" href={img('wall-1536')} media="(min-width: 900px)" fetchpriority="high" />
	{@html `<script type="application/ld+json">${jsonLd}</` + `script>`}
</svelte:head>

<section class="hero on-dark">
	<!-- Сцена держит пропорции фото и обрезается как object-fit: cover, поэтому краска и размеры не съезжают с кирпича -->
	<div class="stage">
		<picture>
			<source media="(max-width: 899.98px)" srcset={img('wall-m-900')} width="900" height="1350" />
			<img
				src={img('wall-1536')}
				width="1536"
				height="1024"
				alt="Стол с дубовой столешницей на чёрном стальном каркасе у старой кирпичной стены"
				fetchpriority="high"
			/>
		</picture>
		<div class="paint">
			<h1>Мебель лофт <span>по вашим</span> <span>размерам</span></h1>
		</div>
		<!-- Размеры мелом на стене: тот же язык, что у чертежа в калькуляторе -->
		<div class="chalk num" aria-hidden="true">
			<span class="chalk__w"><b>{heroSpec.length}</b></span>
			<span class="chalk__h"><b>{heroSpec.height}</b></span>
		</div>
	</div>
	<div class="hero__text">
		<p>
			Варим каркасы из стальной трубы и собираем столешницы из массива в мастерской в Москве. Стол,
			стойку или стеллаж можно посчитать прямо здесь.
		</p>
		<div class="hero__actions">
			<a class="btn" href="{home}#raschet">Рассчитать стоимость</a>
			<a class="link" href="{home}#izdeliya">Смотреть изделия</a>
		</div>
	</div>
</section>

<div class="beam" aria-hidden="true"></div>

<section class="tex-concrete goods" aria-labelledby="izdeliya">
	<h2 class="sign" id="izdeliya">Изделия</h2>
	<!-- Стальная перегородка с переплётом: каркас из той же трубы, что и мебель -->
	<ul class="partition">
		{#each products as p (p.id)}
			<li class="pane pane--{p.id}">
				<a href="{home}#raschet" onclick={() => (pick.product = p.id)}>
					<span class="pane__glass">
						<img
							src={img(`${p.image}-560`)}
							srcset="{img(`${p.image}-560`)} 560w, {img(`${p.image}-1000`)} 1000w"
							sizes={p.id === 'bar' ? '(min-width: 900px) 50vw, 100vw' : '(min-width: 900px) 34vw, (min-width: 600px) 50vw, 100vw'}
							width="1000"
							height="1000"
							alt={p.alt}
							loading="lazy"
							decoding="async"
						/>
					</span>
					<div class="pane__plate">
						<h3>{p.title}</h3>
						<span class="pane__price num">от {rub(priceFrom(p.id))}</span>
						<span class="pane__text">{p.text}</span>
						<span class="pane__go">Рассчитать</span>
					</div>
				</a>
			</li>
		{/each}
	</ul>
</section>

<div class="beam" aria-hidden="true"></div>

<section class="tex-steel on-dark shop" aria-labelledby="raschet">
	<div class="wrap">
		<h2 class="sign" id="raschet">Расчёт стоимости</h2>
		<Calculator />
	</div>
</section>

<div class="beam" aria-hidden="true"></div>

<section class="tex-concrete stock" aria-labelledby="materialy">
	<h2 class="sign" id="materialy">Материалы</h2>

	<div class="wood">
		<div class="stock__text">
			<h3>Дерево</h3>
			<p>
				Сосна, ясень и дуб. Покрываем маслом с твёрдым воском или матовым лаком, по желанию тонируем.
			</p>
		</div>
		<ul class="boards" aria-label="Толщина щита">
			{#each boards as mm (mm)}
				<li style:--mm={mm}><span class="num">{mm}&nbsp;мм</span><i></i></li>
			{/each}
		</ul>
	</div>

	<div class="pair">
		<figure>
			<img
				src={img('mat-metal-560')}
				srcset="{img('mat-metal-560')} 560w, {img('mat-metal-1000')} 1000w"
				sizes="(min-width: 760px) 50vw, 100vw"
				width="1000"
				height="1000"
				alt="Сварной угол каркаса из чёрной квадратной трубы"
				loading="lazy"
				decoding="async"
			/>
			<figcaption>
				<h3>Металл</h3>
				<p>Квадратная труба. Швы зачищаем, каркас красим порошковой краской.</p>
				<ul class="tubes" aria-label="Сечение трубы">
					{#each tubes as t (t.label)}
						<li style:--mm={t.mm}><i></i><span class="num">{t.label}</span></li>
					{/each}
				</ul>
			</figcaption>
		</figure>
		<figure>
			<img
				src={img('mat-resin-560')}
				srcset="{img('mat-resin-560')} 560w, {img('mat-resin-1000')} 1000w"
				sizes="(min-width: 760px) 50vw, 100vw"
				width="1000"
				height="1000"
				alt="Слэб ореха с заливкой дымчатой эпоксидной смолой"
				loading="lazy"
				decoding="async"
			/>
			<figcaption>
				<h3>Слэб и смола</h3>
				<p>
					Цельный спил с живым краем. Трещины и «реку» между половинами заливаем эпоксидной смолой и
					полируем.
				</p>
			</figcaption>
		</figure>
	</div>

	<div class="colors">
		<div class="stock__text">
			<h3>Цвета каркаса</h3>
			<p>Семь цветов держим в работе. Другой оттенок подберём по каталогу RAL.</p>
		</div>
		<!-- Семь крашеных труб -->
		<ul class="rack">
			{#each frameColors as c (c.id)}
				<li><i style:background-color={c.hex}></i><span>{c.label}</span></li>
			{/each}
		</ul>
	</div>
</section>

<div class="beam" aria-hidden="true"></div>

<section class="works" aria-labelledby="raboty">
	<h2 class="sign" id="raboty">Работы</h2>
	<div class="works__grid">
		<figure>
			<img
				src={img('work-cafe-800')}
				srcset="{img('work-cafe-800')} 800w, {img('work-cafe-1536')} 1536w"
				sizes="(min-width: 900px) 58vw, 100vw"
				width="1536"
				height="1024"
				alt="Кофейня: длинная барная стойка из дуба на чёрном каркасе и стеллаж за ней"
				loading="lazy"
				decoding="async"
			/>
			<figcaption>Кофейня: барная стойка, четыре стула и стеллаж за стойкой</figcaption>
		</figure>
		<figure>
			<img
				src={img('work-office-800')}
				srcset="{img('work-office-800')} 800w, {img('work-office-1536')} 1536w"
				sizes="(min-width: 900px) 42vw, 100vw"
				width="1536"
				height="1024"
				alt="Переговорная: большой дубовый стол на стальных опорах и стеллаж вдоль стены"
				loading="lazy"
				decoding="async"
			/>
			<figcaption>Офис: стол для переговоров и стеллаж вдоль стены</figcaption>
		</figure>
	</div>
	{#if site.demo}
		<p class="demo">Фотографии на странице временные. Заменим их снимками ваших работ.</p>
	{/if}
</section>

<section class="tex-concrete order" aria-labelledby="zakaz">
	<h2 class="sign" id="zakaz">Как заказать</h2>
	<!-- Кран-балка: на каждой цепи висит то, что происходит на этом шаге. На телефоне балка листается вбок -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		class="crane"
		role="region"
		aria-label="Пять шагов заказа"
		tabindex={railScroll ? 0 : undefined}
		bind:this={rail}
		bind:clientWidth={railWidth}
	>
		<ol class={['loads', { arrived }]}>
			{#each steps as st, i (st.title)}
				<li style:--i={i}>
					<div class="load">
						<!-- Цифры сварены из той же трубы, что и мебель, с одной дубовой перекладиной -->
						<img class="load__n" src={img(`digit-${i + 1}`)} width="170" height="361" alt="" loading="lazy" decoding="async" />
						<i class="trolley" aria-hidden="true"></i>
						<img
							class="load__img"
							src={img(`step-${i + 1}-360`)}
							srcset="{img(`step-${i + 1}-360`)} 360w, {img(`step-${i + 1}-640`)} 640w"
							sizes="(min-width: 1000px) 20vw, 260px"
							width="640"
							height="960"
							alt=""
							loading="lazy"
							decoding="async"
						/>
					</div>
					<h3>{st.title}</h3>
					<p>{st.text}</p>
				</li>
			{/each}
		</ol>
	</div>

	<!-- Доставка: грузовик мастерской. На ПК надпись на тенте, на телефоне над машиной, а на тенте логотип -->
	<aside class={['road', truck]} aria-label="Бесплатная доставка" bind:this={road}>
		<div class="truck">
			<div class="truck__text">
				<p class="truck__big num"><span>От {rub(site.freeDeliveryFrom)}</span> <span>доставка бесплатно</span></p>
				<p>По Москве в пределах МКАД или до транспортной компании.</p>
			</div>
			<div class="truck__body" aria-hidden="true">
				<img
					src={img('truck-800')}
					srcset="{img('truck-800')} 800w, {img('truck-1516')} 1516w"
					sizes="(min-width: 900px) min(1200px, 92vw), 100vw"
					width="1516"
					height="702"
					alt=""
					loading="lazy"
					decoding="async"
				/>
				<img class="rim rim--rear" src={img('rim-rear')} width="146" height="146" alt="" loading="lazy" decoding="async" />
				<img class="rim rim--front" src={img('rim-front')} width="146" height="146" alt="" loading="lazy" decoding="async" />
				<span class="truck__logo"><Logo /></span>
			</div>
		</div>
	</aside>
</section>

<style>
	/* ---------- Первый экран: краска по кирпичу ---------- */
	.hero {
		--h: clamp(690px, 100svh, 186cqw);
		--sw: max(100cqw, calc(var(--h) / 1.5)); /* ширина сцены, фото 2:3 */
		--sh: calc(var(--sw) * 1.5);
		--off: calc((var(--sw) - 100cqw) / 2);
		position: relative;
		height: var(--h);
		overflow: hidden;
		background: var(--color-brick);
		color: var(--color-paint);
	}
	.stage {
		position: absolute;
		bottom: 0;
		left: calc(-1 * var(--off));
		width: var(--sw);
		height: var(--sh);
	}
	.stage img {
		display: block;
		width: 100%;
		height: 100%;
	}
	/* Тень под текстом: светлая краска читается и на освещённом кирпиче, и на полу */
	.stage picture::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(rgb(18 10 8 / 0.42) 58%, rgb(18 10 8 / 0) 76%);
	}
	/* Маска снята с рельефа этого же фото: в швах и щербинах краски нет. Второй слой держит буквы читаемыми */
	.paint {
		position: absolute;
		inset: 0;
		mask:
			url('../lib/assets/tex/wall-m-worn.webp') center / 100% 100% luminance,
			linear-gradient(#737373, #737373) luminance;
	}
	h1 {
		position: absolute;
		left: calc(var(--off) + var(--inset));
		top: calc(var(--sh) - var(--h) + 88px);
		font-size: 16.9cqw;
		line-height: 0.86;
		letter-spacing: -0.02em;
		white-space: nowrap;
	}
	h1 span {
		display: block;
	}
	.hero__text {
		position: absolute;
		top: calc(88px + 16.9cqw * 2.58 + 20px);
		left: var(--inset);
		right: var(--gutter);
		max-width: 27rem;
		font-size: 1.1rem;
		font-weight: 500;
		text-shadow: 0 1px 10px rgb(30 12 8 / 0.75);
	}
	.hero__actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 28px;
		margin-top: 20px;
		text-shadow: none;
	}
	.hero__actions .link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: 600;
	}

	/* На телефоне изделия и так сразу под первым экраном */
	@media (max-width: 599.98px) {
		.hero__actions .link {
			display: none;
		}
	}
	@media (max-width: 359.98px) {
		.chalk {
			display: none;
		}
	}

	/* Размерные линии мелом. Координаты в процентах от фото */
	.chalk span {
		position: absolute;
		color: var(--color-paint);
		filter: drop-shadow(0 0 3px rgb(30 12 8 / 0.8));
	}
	.chalk b {
		position: absolute;
		font-family: var(--font-display);
		font-weight: 800;
		font-size: clamp(1.15rem, 2.1cqw, 2rem);
		line-height: 1;
	}
	.chalk__w {
		left: var(--tx1);
		width: calc(var(--tx2) - var(--tx1));
		top: calc(var(--ty1) - 4.6%);
		height: 3.4%;
		border-inline: 2px solid;
		background: linear-gradient(currentColor, currentColor) center 35% / 100% 2px no-repeat;
	}
	.chalk__w b {
		left: 50%;
		bottom: calc(65% + 8px);
		translate: -50% 0;
	}
	.chalk__h {
		display: none;
		left: calc(var(--tx2) + 1.4%);
		width: 2.2%;
		top: var(--ty1);
		height: calc(var(--ty2) - var(--ty1));
		border-block: 2px solid;
		background: linear-gradient(currentColor, currentColor) 70% center / 2px 100% no-repeat;
	}
	.chalk__h b {
		left: calc(70% + 6px);
		top: 50%;
		translate: 0 -50%;
		writing-mode: vertical-rl;
		rotate: 180deg;
	}
	.stage {
		--tx1: 12.5%;
		--tx2: 88.2%;
		--ty1: 75.4%;
		--ty2: 93.1%;
	}
	@media (min-width: 900px) {
		.hero {
			--h: clamp(660px, 100svh, 66cqw);
			--sw: max(100cqw, calc(var(--h) * 1.5));
			--sh: calc(var(--sw) / 1.5);
			--off: calc(var(--sw) - 100cqw); /* фото прижато вправо: стол всегда в кадре */
			/* третий предел: самая длинная нижняя строка не доходит до стола */
			--fs: min(
				11.4cqw,
				calc(var(--h) * 0.205),
				calc((100cqw - 0.4615 * var(--sw) - var(--inset) - 24px) / 4.05)
			);
		}
		.stage {
			--tx1: 53.85%;
			--tx2: 93.2%;
			--ty1: 67.9%;
			--ty2: 90%;
		}
		.stage picture::after {
			background: linear-gradient(90deg, rgb(18 10 8 / 0.58) 20%, rgb(18 10 8 / 0) 56%);
		}
		.paint {
			mask:
				url('../lib/assets/tex/wall-worn.webp') center / 100% 100% luminance,
				linear-gradient(#737373, #737373) luminance;
		}
		h1 {
			top: calc(var(--sh) - var(--h) + 104px);
			font-size: var(--fs);
		}
		.hero__text {
			top: calc(104px + var(--fs) * 2.58 + 22px);
			right: auto;
			max-width: min(29rem, 42cqw);
			font-size: 1.15rem;
		}
		.chalk__h {
			display: block;
		}
	}
	/* Одно движение при загрузке: мел прочерчивает размеры */
	@media (prefers-reduced-motion: no-preference) {
		.chalk__w {
			animation: chalk-w 0.9s 0.35s var(--ease-out) both;
		}
		.chalk__h {
			animation: chalk-h 0.7s 1s var(--ease-out) both;
		}
	}
	@keyframes chalk-w {
		from {
			clip-path: inset(-60px 100% -10px -4px);
		}
		to {
			clip-path: inset(-60px -4px -10px -4px);
		}
	}
	@keyframes chalk-h {
		from {
			clip-path: inset(-4px -90px 100% -4px);
		}
		to {
			clip-path: inset(-4px -90px -4px -4px);
		}
	}

	/* ---------- Изделия: стальная перегородка ---------- */
	.goods .sign {
		padding: clamp(48px, 7vw, 96px) var(--inset) clamp(24px, 3vw, 40px);
	}
	.partition {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--bar);
		padding: var(--bar);
		background: var(--color-dark-2);
	}
	.pane {
		min-width: 0;
		background: #0c0d0e;
	}
	.pane a {
		display: flex;
		flex-direction: column;
		height: 100%;
		color: var(--color-on-dark);
		text-decoration: none;
	}
	.pane a:focus-visible {
		position: relative;
		z-index: 1;
		outline-color: var(--color-accent);
	}
	.pane__glass {
		flex: 1 1 auto;
		display: block;
		aspect-ratio: 5 / 4;
		min-height: 0;
		overflow: hidden;
		perspective: 1400px;
	}
	.pane__glass img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 0.5s var(--ease-out);
	}
	.pane__plate {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 4px 16px;
		align-items: baseline;
		padding: 16px 18px 10px;
		background: var(--color-dark-2);
	}
	.pane h3 {
		font-size: clamp(1.4rem, 7.2cqw, 1.75rem);
	}
	.pane__price {
		font-family: var(--font-display);
		font-weight: 800;
		font-size: 1.35rem;
		line-height: 1;
		color: var(--color-accent);
		white-space: nowrap;
	}
	.pane__text {
		grid-column: 1 / -1;
		max-width: 44ch;
		color: var(--color-on-dark-muted);
	}
	.pane__go {
		grid-column: 1 / -1;
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: 600;
		text-decoration: underline;
		text-decoration-thickness: from-font;
		text-underline-offset: 0.2em;
	}
	@media (min-width: 600px) {
		.partition {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.pane--bar {
			grid-column: 1 / -1;
		}
		.pane--bar .pane__glass {
			aspect-ratio: 16 / 9;
		}
	}
	@media (min-width: 900px) {
		.partition {
			grid-template-columns: repeat(12, minmax(0, 1fr));
		}
		.pane h3 {
			font-size: clamp(1.5rem, 2.2cqw, 2.2rem);
		}
		.pane--bar {
			grid-column: span 7;
		}
		.pane--table {
			grid-column: span 5;
		}
		.pane--shelf,
		.pane--stool,
		.pane--reception {
			grid-column: span 4;
		}
		.pane--bar .pane__glass,
		.pane--table .pane__glass {
			aspect-ratio: auto;
			height: clamp(360px, 40cqw, 640px);
		}
	}
	/* Створка открывается на горизонтальной оси, как в заводском окне */
	@media (hover: hover) and (pointer: fine) {
		.pane a:hover .pane__glass img {
			transform: rotateX(-14deg) scale(0.97);
		}
		.pane a:hover .pane__go {
			color: var(--color-accent);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pane a:hover .pane__glass img {
			transform: none;
		}
	}

	/* ---------- Расчёт ---------- */
	.shop {
		padding-block: clamp(56px, 8vw, 112px);
	}

	/* ---------- Материалы в натуре ---------- */
	.stock .sign {
		padding: clamp(56px, 8vw, 112px) var(--inset) clamp(28px, 4vw, 56px);
	}
	.stock h3 {
		font-size: clamp(2rem, 3.4cqw, 3rem);
	}
	.stock p {
		margin-top: 12px;
		max-width: 40ch;
		font-size: 1.1rem;
	}
	.stock__text {
		padding-inline: var(--inset) var(--gutter);
	}
	.wood,
	.colors {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 28px;
	}
	.boards {
		display: grid;
		gap: 14px;
		padding-inline-start: var(--gutter);
	}
	.boards li {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.boards span {
		flex: 0 0 3.6rem;
		font-family: var(--font-display);
		font-weight: 800;
		font-size: 1.35rem;
		white-space: nowrap;
	}
	.boards i {
		flex: 1 1 auto;
		height: calc(var(--mm) * var(--k, 1.2px));
		background: #b98a55 url('../lib/assets/tex/oak.webp') left center / 1200px auto;
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.35),
			0 10px 14px -6px rgb(0 0 0 / 0.45);
	}
	.boards li:nth-child(2) i {
		background-position: -260px 30%;
	}
	.boards li:nth-child(3) i {
		background-position: -90px 78%;
	}
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 40px var(--bar);
		margin-top: clamp(48px, 7vw, 96px);
	}
	.pair img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 3 / 2;
		object-fit: cover;
	}
	.pair figcaption {
		padding: 22px var(--gutter) 0;
	}
	.tubes {
		display: flex;
		align-items: flex-end;
		gap: 28px;
		margin-top: 22px;
	}
	.tubes li {
		display: grid;
		justify-items: start;
		gap: 8px;
	}
	.tubes i {
		width: calc(var(--mm) * 1.2px);
		height: calc(var(--mm) * 1.2px);
		border: 4px solid var(--color-dark-2);
	}
	.tubes span {
		font-family: var(--font-display);
		font-weight: 800;
		font-size: 1.2rem;
	}
	.colors {
		padding-block: clamp(56px, 8vw, 104px) clamp(56px, 8vw, 112px);
	}
	.rack {
		display: grid;
		gap: 10px;
		padding-inline-start: var(--gutter);
	}
	.rack li {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.rack span {
		order: -1;
		flex: 0 0 7.2rem;
		font-weight: 600;
	}
	/* объём квадратной трубы: светлая верхняя кромка, тёмный низ */
	.rack i {
		flex: 1 1 auto;
		height: 34px;
		background-image: linear-gradient(
			rgb(255 255 255 / 0.34) 0 4px,
			rgb(255 255 255 / 0) 4px 80%,
			rgb(0 0 0 / 0.28) 80%
		);
		box-shadow: 0 8px 12px -6px rgb(0 0 0 / 0.45);
	}
	@media (min-width: 760px) {
		.pair {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.pair img {
			aspect-ratio: 4 / 3;
		}
		.pair figure:first-child figcaption {
			padding-inline-start: var(--inset);
		}
	}
	@media (min-width: 900px) {
		.wood,
		.colors {
			grid-template-columns: minmax(0, 0.62fr) minmax(0, 1fr);
			align-items: center;
		}
		.boards {
			--k: 1.9px;
			gap: 20px;
			padding: 0;
		}
		.rack {
			padding: 0;
		}
	}

	/* ---------- Работы ---------- */
	.works {
		background: var(--color-dark-2);
		color: var(--color-on-dark);
		padding-bottom: clamp(32px, 4vw, 56px);
	}
	.works .sign {
		padding: clamp(56px, 8vw, 112px) var(--inset) clamp(28px, 4vw, 48px);
	}
	.works__grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 32px var(--bar);
	}
	.works img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 3 / 2;
		object-fit: cover;
	}
	.works figcaption {
		padding: 14px var(--gutter) 0;
		color: var(--color-on-dark-muted);
	}
	.demo {
		margin: 32px var(--inset) 0;
		padding: 10px 14px;
		border: 1.5px dashed var(--color-steel-line);
		width: fit-content;
	}
	@media (min-width: 900px) {
		.works__grid {
			grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
		}
		.works img {
			aspect-ratio: auto;
			height: clamp(380px, 40cqw, 720px);
		}
		.works figure:first-child figcaption {
			padding-inline-start: var(--inset);
		}
	}

	/* ---------- Как заказать: кран-балка ---------- */
	.order {
		padding-top: clamp(56px, 8vw, 112px);
		overflow: clip;
	}
	.order .sign {
		padding: 0 var(--inset) clamp(28px, 4vw, 56px);
	}
	.crane {
		--rail: 30px;
		position: relative;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scroll-snap-type: x proximity;
		scroll-padding-inline: var(--inset);
		scrollbar-width: none;
	}
	.crane::-webkit-scrollbar {
		display: none;
	}
	.crane:focus-visible {
		outline-offset: -4px;
	}
	/* двутавр: полки светлее, стенка в тени */
	.loads {
		display: flex;
		width: max-content;
		min-width: 100%;
		padding-inline: var(--inset);
		background: linear-gradient(#5d6568 0 2px, #2c3133 2px 7px, #0f1112 7px 9px, #1d2122 9px 21px, #0f1112 21px 23px, #3b4244 23px 25px, #23282a 25px 30px)
			top / 100% var(--rail) no-repeat;
	}
	.loads li {
		flex: 0 0 min(74cqw, 290px);
		scroll-snap-align: start;
		padding-inline-end: 28px;
	}
	.load {
		position: relative;
		padding-top: var(--rail);
		margin-bottom: 20px;
	}
	/* Цифра приварена снизу к балке */
	.load__n {
		position: absolute;
		left: 0;
		top: calc(var(--rail) - 2px);
		width: 21%;
		height: auto;
		filter: drop-shadow(7px 9px 5px rgb(0 0 0 / 0.34));
	}
	.trolley {
		position: absolute;
		z-index: 1;
		left: 50%;
		top: 13px;
		width: 62px;
		height: 32px;
		translate: -50% 0;
		background:
			radial-gradient(circle at 14px 9px, #6d7679 0 2.5px, #0d0f10 3px 7px, transparent 7.5px),
			radial-gradient(circle at 48px 9px, #6d7679 0 2.5px, #0d0f10 3px 7px, transparent 7.5px),
			linear-gradient(#4b5355, #2a2f31 30%, #17191a);
		box-shadow: 0 4px 6px -2px rgb(0 0 0 / 0.55);
	}
	.load__img {
		position: relative;
		display: block;
		width: 100%;
		height: auto;
		margin-top: -6px;
		transform-origin: 50% 0;
		filter: drop-shadow(10px 14px 9px rgb(0 0 0 / 0.3));
	}
	.loads h3 {
		font-size: 1.75rem;
	}
	.loads p {
		margin-top: 8px;
	}
	@media (min-width: 1000px) {
		.crane {
			overflow: visible;
		}
		.loads {
			display: grid;
			grid-template-columns: repeat(5, minmax(0, 1fr));
			gap: clamp(20px, 2.4vw, 36px);
			width: auto;
		}
		.loads li {
			padding: 0;
		}
		.loads h3 {
			font-size: clamp(1.35rem, 1.9cqw, 1.64rem);
		}
	}
	/* Груз приехал и успокаивается: затухающий маятник */
	@media (prefers-reduced-motion: no-preference) {
		.arrived .load__img {
			animation: settle 2.6s calc(var(--i) * 0.09s) ease-in-out both;
		}
	}
	@keyframes settle {
		0% {
			transform: rotate(0);
		}
		14% {
			transform: rotate(3.4deg);
		}
		34% {
			transform: rotate(-2.3deg);
		}
		54% {
			transform: rotate(1.3deg);
		}
		74% {
			transform: rotate(-0.6deg);
		}
		100% {
			transform: rotate(0);
		}
	}

	/* ---------- Доставка: грузовик на балке ---------- */
	.road {
		--w: calc(100cqw - 20px); /* ширина машины */
		--go: calc(-1.26 * var(--w)); /* путь до места */
		--drive: 2.2s cubic-bezier(0.16, 0.72, 0.24, 1);
		margin-top: clamp(48px, 7vw, 96px);
	}
	.truck__text {
		padding-inline: var(--inset);
		font-size: 1.1rem;
		font-weight: 600;
	}
	.truck__big {
		margin-bottom: 0.2em;
		font-family: var(--font-display);
		font-weight: 900;
		font-size: clamp(2.2rem, 12cqw, 5rem);
		line-height: 0.92;
		letter-spacing: -0.01em;
		text-transform: uppercase;
	}
	.truck__big span {
		display: block;
	}
	.truck__body {
		position: relative;
		width: var(--w);
		margin: 28px 0 0 8px;
	}
	/* тень под машиной */
	.truck__body::before {
		content: '';
		position: absolute;
		inset: auto 3% -1.6% 3%;
		height: 5%;
		background:
			radial-gradient(closest-side, rgb(0 0 0 / 0.75), rgb(0 0 0 / 0)) 12% 50% / 30% 100% no-repeat,
			radial-gradient(closest-side, rgb(0 0 0 / 0.75), rgb(0 0 0 / 0)) 100% 50% / 30% 100% no-repeat,
			radial-gradient(closest-side, rgb(0 0 0 / 0.4), rgb(0 0 0 / 0));
	}
	.truck__body > img {
		position: relative;
		display: block;
		width: 100%;
		height: auto;
	}
	.truck__body > .rim {
		position: absolute;
		top: 71%;
		width: 9.63%;
	}
	.rim--rear {
		left: 19.53%;
	}
	.rim--front {
		left: 83.61%;
	}
	.truck__logo {
		position: absolute;
		left: 20%;
		top: 13%;
		width: 26%;
		color: #1b1408;
		mix-blend-mode: multiply;
	}
	@media (min-width: 900px) {
		.road {
			--w: min(1200px, 100cqw - 2 * var(--gutter));
		}
		.truck {
			position: relative;
			width: var(--w);
			margin-inline-start: var(--inset);
		}
		.truck__body {
			margin: 0;
		}
		.truck__logo {
			display: none;
		}
		/* поле тента на фото: 66% ширины и 46% высоты машины */
		.truck__text {
			position: absolute;
			z-index: 1;
			left: 0;
			top: 0;
			display: flex;
			flex-direction: column;
			justify-content: center;
			width: 66%;
			height: 45%;
			padding: 0 0 0 4.4%;
			color: #1b1408;
			mix-blend-mode: multiply;
			font-size: max(16px, calc(var(--w) * 0.0185));
		}
		.truck__big {
			font-size: calc(var(--w) * 0.0595);
			white-space: nowrap;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.away .truck__body,
		.away .truck__text {
			transform: translateX(var(--go));
		}
		.arriving .truck__body,
		.arriving .truck__text {
			transition: transform var(--drive);
		}
		/* колесо проходит тот же путь: 1,26 ширины машины при радиусе 0,084 ширины — 860 градусов */
		.away .rim {
			rotate: -860deg;
		}
		.arriving .rim {
			transition: rotate var(--drive);
		}
	}
	/* на телефоне едет только машина, надпись на стене стоит */
	@media (max-width: 899.98px) {
		.away .truck__text {
			transform: none;
		}
	}
</style>
