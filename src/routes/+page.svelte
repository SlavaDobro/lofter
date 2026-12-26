<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import Calculator from '#lib/components/Calculator.svelte';
	import StepHead from '#lib/components/StepHead.svelte';
	import { pick } from '#lib/pick.svelte.js';
	import { defaultSpec, estimate, priceFrom, rub, type ProductId } from '#lib/pricing.js';
	import { frameColors, site } from '#lib/site.js';

	const home = resolve('/');
	const img = (name: string) => asset(`img/${name}.webp` as Parameters<typeof asset>[0]);

	// Стол с первого экрана — тот же, что калькулятор показывает по умолчанию
	const heroSpec = defaultSpec('table');
	const heroEst = estimate(heroSpec);

	const products: { id: ProductId; title: string; text: string; image: string; alt: string; big?: boolean }[] = [
		{
			id: 'bar',
			title: 'Барные стойки',
			text: 'Для кухни, кафе и бара. Длина до 4 м, внизу подножка из той же трубы.',
			image: 'cat-bar',
			alt: 'Барная стойка с дубовой столешницей на чёрном стальном каркасе и три табурета',
			big: true
		},
		{
			id: 'table',
			title: 'Столы и столешницы',
			text: 'Обеденные, рабочие, переговорные. Щит из массива, слэб с живым краем или со смолой.',
			image: 'cat-table',
			alt: 'Стол со столешницей из слэба дуба на чёрных стальных опорах',
			big: true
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

	const materials = [
		{
			title: 'Дерево',
			image: 'mat-wood',
			alt: 'Поверхность дубовой столешницы под маслом',
			text: 'Сосна, ясень и дуб в щитах толщиной 30, 40 и 60 мм. Покрываем маслом с твёрдым воском или матовым лаком, по желанию тонируем.'
		},
		{
			title: 'Металл',
			image: 'mat-metal',
			alt: 'Сварной угол каркаса из чёрной квадратной трубы',
			text: 'Квадратная труба 20×20, 40×40 и 60×60 мм. Швы зачищаем, каркас красим порошковой краской.'
		},
		{
			title: 'Слэб и смола',
			image: 'mat-resin',
			alt: 'Слэб ореха с заливкой дымчатой эпоксидной смолой',
			text: 'Цельный спил с живым краем. Трещины и «реку» между половинами заливаем эпоксидной смолой и полируем.'
		}
	];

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
	<meta property="og:image" content={img('hero-1536')} />
	<link rel="preload" as="image" href={img('hero-1536')} imagesrcset="{img('hero-960')} 960w, {img('hero-1536')} 1536w" imagesizes="(min-width: 960px) 56vw, 100vw" fetchpriority="high" />
	{@html `<script type="application/ld+json">${jsonLd}</` + `script>`}
</svelte:head>

<section class="hero">
	<div class="hero__text">
		<h1>Мебель лофт по вашим размерам</h1>
		<p class="hero__lead">
			Варим каркасы из стальной трубы и собираем столешницы из массива в мастерской в Москве. Стол,
			стойку или стеллаж можно посчитать прямо здесь.
		</p>
		<div class="hero__actions">
			<a class="btn" href="{home}#raschet">Рассчитать стоимость</a>
			<a class="link" href="{home}#izdeliya">Смотреть изделия</a>
		</div>
	</div>

	<figure class="hero__figure">
		<div class="hero__photo">
			<img
				src={img('hero-1536')}
				srcset="{img('hero-960')} 960w, {img('hero-1536')} 1536w"
				sizes="(min-width: 960px) 56vw, 100vw"
				width="1536"
				height="1024"
				alt="Стол с дубовой столешницей на чёрном стальном каркасе у бетонной стены, вид спереди"
				fetchpriority="high"
			/>
			<!-- Размерные линии поверх фото: тот же язык, что у чертежа в калькуляторе -->
			<svg class="hero__dims" viewBox="0 0 150 100" aria-hidden="true">
				<path class="d d1" pathLength="1" d="M30.45 49.5V39.5" />
				<path class="d d1" pathLength="1" d="M119.25 49.5V39.5" />
				<path class="d d2" pathLength="1" d="M30.45 42H119.25" />
				<path class="d t d3" pathLength="1" d="M29.45 43L31.45 41M118.25 43L120.25 41" />
				<path class="d d4" pathLength="1" d="M121.5 51.5H132.5" />
				<path class="d d4" pathLength="1" d="M118 88.7H132.5" />
				<path class="d d5" pathLength="1" d="M129.5 51.5V88.7" />
				<path class="d t d6" pathLength="1" d="M128.5 52.5L130.5 50.5M128.5 89.7L130.5 87.7" />
			</svg>
			<span class="hero__mark hero__mark--w num" aria-hidden="true">{heroSpec.length}</span>
			<span class="hero__mark hero__mark--h num" aria-hidden="true">{heroSpec.height}</span>
		</div>
		<figcaption>
			На фото: дуб {heroSpec.thickness} мм, каркас 40×40 мм,
			<span class="num nw">{heroSpec.length} × {heroSpec.depth} × {heroSpec.height} мм</span>. По калькулятору
			<span class="num nw">{rub(heroEst.low).replace('\u00A0₽', '')} – {rub(heroEst.high)}</span>.
		</figcaption>
	</figure>
</section>

<section class="section" aria-labelledby="izdeliya">
	<StepHead id="izdeliya">Изделия</StepHead>
	<div class="wrap">
		<ul class="products">
			{#each products as p (p.id)}
				<li class={{ big: p.big }}>
					<a class="product" href="{home}#raschet" onclick={() => (pick.product = p.id)}>
						<span class="ph">
							<img
								src={img(`${p.image}-560`)}
								srcset="{img(`${p.image}-560`)} 560w, {img(`${p.image}-1000`)} 1000w"
								sizes={p.big ? '(min-width: 760px) 50vw, 100vw' : '(min-width: 760px) 33vw, 100vw'}
								width="1000"
								height="1000"
								alt={p.alt}
								loading="lazy"
								decoding="async"
							/>
							<span class="tab num">от {rub(priceFrom(p.id))}</span>
						</span>
						<h3>{p.title}</h3>
						<span class="product__text">{p.text}</span>
						<span class="product__go">Рассчитать</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>

<section class="section section--dark on-dark" aria-labelledby="raschet">
	<StepHead id="raschet" flip>Расчёт стоимости</StepHead>
	<div class="wrap">
		<p class="intro">
			Выберите изделие, задайте размеры и материалы. Цена и чертёж пересчитываются сразу.
		</p>
		<Calculator />
	</div>
</section>

<section class="section" aria-labelledby="materialy">
	<StepHead id="materialy">Материалы</StepHead>
	<div class="wrap">
		<ul class="materials">
			{#each materials as m (m.title)}
				<li>
					<div class="ph">
						<img
							src={img(`${m.image}-560`)}
							srcset="{img(`${m.image}-560`)} 560w, {img(`${m.image}-1000`)} 1000w"
							sizes="(min-width: 760px) 33vw, 100vw"
							width="1000"
							height="1000"
							alt={m.alt}
							loading="lazy"
							decoding="async"
						/>
						<h3 class="tab">{m.title}</h3>
					</div>
					<p>{m.text}</p>
				</li>
			{/each}
		</ul>

		<div class="colors">
			<div class="colors__text">
				<h3>Цвета каркаса</h3>
				<p>Семь цветов держим в работе. Другой оттенок подберём по каталогу RAL.</p>
			</div>
			<ul class="colors__list">
				{#each frameColors as c (c.id)}
					<li><i style:background={c.hex}></i>{c.label}</li>
				{/each}
			</ul>
		</div>
	</div>
</section>

<section class="section" aria-labelledby="raboty">
	<StepHead id="raboty" flip>Работы</StepHead>
	<div class="wrap works">
		<figure>
			<span class="ph ph--wide">
				<img
					src={img('work-cafe-800')}
					srcset="{img('work-cafe-800')} 800w, {img('work-cafe-1536')} 1536w"
					sizes="(min-width: 760px) 50vw, 100vw"
					width="1536"
					height="1024"
					alt="Кофейня: длинная барная стойка из дуба на чёрном каркасе и стеллаж за ней"
					loading="lazy"
					decoding="async"
				/>
			</span>
			<figcaption>Кофейня: барная стойка, четыре стула и стеллаж за стойкой</figcaption>
		</figure>
		<figure>
			<span class="ph ph--wide">
				<img
					src={img('work-office-800')}
					srcset="{img('work-office-800')} 800w, {img('work-office-1536')} 1536w"
					sizes="(min-width: 760px) 50vw, 100vw"
					width="1536"
					height="1024"
					alt="Переговорная: большой дубовый стол на стальных опорах и стеллаж вдоль стены"
					loading="lazy"
					decoding="async"
				/>
			</span>
			<figcaption>Офис: стол для переговоров и стеллаж вдоль стены</figcaption>
		</figure>
		{#if site.demo}
			<p class="demo">Фотографии на странице временные. Заменим их снимками ваших работ.</p>
		{/if}
	</div>
</section>

<section class="section" aria-labelledby="zakaz">
	<StepHead id="zakaz">Как заказать</StepHead>
	<div class="wrap order">
		<ol class="steps">
			{#each steps as s, i (s.title)}
				<li>
					<span class="steps__n num" aria-hidden="true">{i + 1}</span>
					<div>
						<h3>{s.title}</h3>
						<p>{s.text}</p>
					</div>
				</li>
			{/each}
		</ol>
		<aside class="delivery">
			<p class="delivery__sum num">от {rub(site.freeDeliveryFrom)}</p>
			<p>При заказе на эту сумму доставка по Москве в пределах МКАД или до транспортной компании бесплатная.</p>
		</aside>
	</div>
</section>

<style>
	/* Первый экран */
	.hero {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 32px;
		padding-block: clamp(16px, 3vw, 40px) clamp(48px, 7vw, 96px);
	}
	.hero__text {
		padding-inline: var(--inset) var(--gutter);
		align-self: center;
	}
	.hero h1 {
		font-size: clamp(3.1rem, 7.6vw, 6.4rem);
		line-height: 0.94;
		letter-spacing: -0.01em;
		max-width: 9.5ch;
	}
	.hero__lead {
		margin-top: 24px;
		max-width: 44ch;
		font-size: 1.15rem;
	}
	.hero__actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 16px 28px;
		margin-top: 32px;
	}
	.hero__actions .link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.hero__figure {
		min-width: 0;
		padding-inline-start: var(--gutter);
	}
	.hero__photo {
		position: relative;
		border-start-start-radius: var(--cut);
		overflow: hidden;
		background: #cfd0cd;
	}
	.hero__photo img {
		display: block;
		width: 100%;
		height: auto;
	}
	.hero__dims {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.d {
		fill: none;
		stroke: #000;
		stroke-width: 0.34;
		stroke-dasharray: 1;
	}
	.d.t {
		stroke-width: 0.5;
	}
	.hero__mark {
		position: absolute;
		font-family: var(--font-display);
		font-weight: 700;
		font-size: clamp(1.05rem, 2.1vw, 1.9rem);
		line-height: 1;
	}
	.hero__mark--w {
		left: 49.9%;
		top: 37%;
		transform: translate(-50%, -50%);
	}
	.hero__mark--h {
		left: 90.3%;
		top: 70.1%;
		transform: translate(-50%, -50%) rotate(-90deg);
	}
	.hero figcaption {
		margin-top: 12px;
		padding-inline-end: var(--gutter);
		color: var(--color-text-muted);
		font-size: 0.94rem;
	}
	@media (min-width: 960px) {
		.hero {
			grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr);
			gap: 48px;
			align-items: center;
		}
		.hero__text {
			padding-inline-end: 0;
		}
		.hero__figure {
			padding-inline-start: 0;
		}
	}
	/* Один акцент первого экрана: размеры «прочерчиваются» поверх фото */
	@media (prefers-reduced-motion: no-preference) {
		.d {
			animation: draw 0.5s var(--ease-out) both;
		}
		.d1 {
			animation-delay: 0.35s;
		}
		.d2 {
			animation-delay: 0.55s;
			animation-duration: 0.8s;
		}
		.d3 {
			animation-delay: 1.2s;
			animation-duration: 0.2s;
		}
		.d4 {
			animation-delay: 1.05s;
		}
		.d5 {
			animation-delay: 1.25s;
			animation-duration: 0.6s;
		}
		.d6 {
			animation-delay: 1.7s;
			animation-duration: 0.2s;
		}
		.hero__mark {
			animation: mark 0.4s ease-out both;
		}
		.hero__mark--w {
			animation-delay: 1.15s;
		}
		.hero__mark--h {
			animation-delay: 1.7s;
		}
	}
	@keyframes draw {
		from {
			stroke-dashoffset: 1;
		}
		to {
			stroke-dashoffset: 0;
		}
	}
	@keyframes mark {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	/* Разделы */
	.section {
		padding-block: clamp(40px, 6vw, 80px);
	}
	.section--dark {
		background: var(--color-dark);
		color: var(--color-on-dark);
		padding-block: clamp(48px, 7vw, 96px);
	}
	.intro {
		max-width: 52ch;
		margin-bottom: clamp(28px, 4vw, 48px);
		font-size: 1.15rem;
		color: var(--color-on-dark-muted);
	}

	/* Фото с одним скруглённым углом и «вкладкой» в углу — приёмы из макета */
	.ph {
		position: relative;
		display: block;
		overflow: hidden;
		border-start-start-radius: var(--cut);
		background: #cfd0cd;
		aspect-ratio: 1;
	}
	.ph--wide {
		aspect-ratio: 3 / 2;
	}
	.ph img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		outline: 1px solid rgb(0 0 0 / 0.1);
		outline-offset: -1px;
	}
	.tab {
		position: absolute;
		inset-inline-end: 0;
		inset-block-end: 0;
		padding: 12px 18px 8px 26px;
		border-start-start-radius: 26px;
		background: var(--color-bg);
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1.35rem;
		line-height: 1;
		text-transform: uppercase;
	}

	.products {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 40px 24px;
	}
	.product {
		display: block;
		color: inherit;
		text-decoration: none;
	}
	.product h3 {
		margin-top: 16px;
		font-size: 1.9rem;
	}
	.product__text {
		display: block;
		margin-top: 8px;
		max-width: 42ch;
		color: var(--color-text-muted);
	}
	.product__go {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: 600;
		text-decoration: underline;
		text-decoration-thickness: from-font;
		text-underline-offset: 0.18em;
	}
	.product .ph img {
		transition: scale 0.5s var(--ease-out);
	}
	@media (hover: hover) and (pointer: fine) {
		.product:hover .ph img {
			scale: 1.03;
		}
		.product:hover .product__go {
			text-decoration-thickness: 2px;
		}
	}
	@media (min-width: 760px) {
		.products {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
		.products li {
			grid-column: span 2;
		}
		.products li.big {
			grid-column: span 3;
		}
		.products li.big .ph {
			aspect-ratio: 4 / 3;
		}
	}

	.materials {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 32px 24px;
	}
	.materials p {
		margin-top: 14px;
		max-width: 44ch;
	}
	.materials .tab {
		color: var(--color-text);
	}
	.materials .ph {
		aspect-ratio: 3 / 2;
	}
	@media (min-width: 760px) {
		.materials {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.materials .ph {
			aspect-ratio: 1;
		}
	}
	.colors {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 20px 48px;
		margin-top: clamp(40px, 6vw, 72px);
		padding-top: 28px;
		border-top: var(--line) solid var(--color-line);
	}
	.colors h3 {
		font-size: 1.9rem;
	}
	.colors__text p {
		margin-top: 8px;
		max-width: 36ch;
		color: var(--color-text-muted);
	}
	.colors__list {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: 16px 12px;
	}
	.colors__list li {
		font-size: 0.94rem;
	}
	.colors__list i {
		display: block;
		aspect-ratio: 1;
		margin-bottom: 8px;
		border-start-start-radius: 26px;
		box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.14);
	}
	@media (min-width: 900px) {
		.colors {
			grid-template-columns: minmax(0, 0.42fr) minmax(0, 1fr);
		}
	}

	.works {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 32px 24px;
	}
	.works figcaption {
		margin-top: 12px;
		color: var(--color-text-muted);
	}
	.demo {
		padding: 10px 14px;
		border: 1.5px dashed var(--color-text);
		font-size: 0.94rem;
		justify-self: start;
	}
	@media (min-width: 760px) {
		.works {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.works .demo {
			grid-column: 1 / -1;
		}
	}

	.order {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 40px 64px;
	}
	.steps li {
		display: grid;
		grid-template-columns: 56px minmax(0, 1fr);
		gap: 4px 16px;
		padding-block: 18px;
		border-bottom: 1px solid var(--color-line-soft);
	}
	.steps li:first-child {
		padding-top: 0;
	}
	.steps__n {
		font-family: var(--font-display);
		font-weight: 800;
		font-size: 3.2rem;
		line-height: 0.9;
	}
	.steps h3 {
		font-size: 1.6rem;
	}
	.steps p {
		margin-top: 6px;
		max-width: 56ch;
		color: var(--color-text-muted);
	}
	.delivery {
		align-self: start;
		padding: 28px 28px 30px;
		border: var(--line) solid var(--color-line);
		border-start-start-radius: var(--cut);
		max-width: 420px;
	}
	.delivery__sum {
		margin-bottom: 10px;
		font-family: var(--font-display);
		font-weight: 800;
		font-size: clamp(2.2rem, 4.4vw, 3rem);
		line-height: 1;
	}
	@media (min-width: 900px) {
		.order {
			grid-template-columns: minmax(0, 1fr) minmax(0, 0.55fr);
		}
	}
</style>
