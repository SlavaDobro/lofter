<script lang="ts">
	import { tick } from 'svelte';
	import { asset } from '$app/paths';
	import Model from './Model.svelte';
	import pine from '#lib/assets/tex/wood-pine.webp';
	import ash from '#lib/assets/tex/wood-ash.webp';
	import oak from '#lib/assets/tex/wood-oak.webp';
	import slab from '#lib/assets/tex/wood-slab.webp';
	import {
		PRICING,
		PRODUCTS,
		defaultSpec,
		describe,
		estimate,
		productRule,
		rub,
		type DimKey,
		type FinishId,
		type ProductId,
		type ProfileId,
		type Spec,
		type Thickness,
		type WoodId
	} from '#lib/pricing.js';
	import { frameColors, site } from '#lib/site.js';
	import { pick } from '#lib/pick.svelte.js';

	let spec = $state<Spec>(defaultSpec('table'));
	const rule = $derived(productRule(spec.product));
	const est = $derived(estimate(spec));

	// Плитка «Изделия» выше по странице может выбрать тип заранее
	$effect(() => {
		if (pick.product) {
			spec = defaultSpec(pick.product, spec);
			pick.product = null;
		}
	});

	function setProduct(id: ProductId) {
		if (id !== spec.product) spec = defaultSpec(id, spec);
	}

	// Поле размера: пробелы и «мм» отбрасываем, мусор оставляет прежнее значение, итог всегда пишем обратно в поле
	function commitDim(key: DimKey, el: HTMLInputElement) {
		const d = rule.dims.find((x) => x.key === key)!;
		const cleaned = el.value.replace(/[^\d.,]/g, '').replace(',', '.');
		const n = cleaned === '' ? NaN : Number(cleaned);
		const v = Number.isFinite(n) ? n : spec[key];
		const next = Math.min(d.max, Math.max(d.min, Math.round(v / d.step) * d.step));
		spec[key] = next;
		el.value = String(next);
	}

	function nudge(key: DimKey, dir: 1 | -1) {
		const d = rule.dims.find((x) => x.key === key)!;
		// крупный шаг до ближайшего круглого числа: 1830 → 1850
		const by = d.max - d.min > 600 ? 50 : 10;
		const v = dir > 0 ? Math.floor(spec[key] / by) * by + by : Math.ceil(spec[key] / by) * by - by;
		spec[key] = Math.min(d.max, Math.max(d.min, v));
	}

	// Размер под рукой подсвечивается на модели
	let active = $state<DimKey | null>(null);

	const isPreset = (size: Partial<Spec>) => (Object.keys(size) as (keyof Spec)[]).every((k) => spec[k] === size[k]);

	// Насколько изменится цена, если выбрать другой вариант
	function delta(change: Partial<Spec>): string {
		const diff = Math.round((estimate({ ...spec, ...change }).total - est.total) / 100) * 100;
		if (!diff) return 'та же цена';
		return `${diff > 0 ? '+' : '−'}${rub(Math.abs(diff))}`;
	}

	// Цена опции на весь заказ, с учётом количества
	const optionCost = (key: 'softSeat' | 'back') =>
		estimate({ ...spec, [key]: true }).total - estimate({ ...spec, [key]: false }).total;

	const woodImage: Record<WoodId, string> = {
		pine,
		ash,
		oak,
		slab,
		resin: asset('img/mat-resin-560.webp' as Parameters<typeof asset>[0])
	};
	const previews = PRODUCTS.map((p) => ({ ...p, spec: defaultSpec(p.id) }));

	function step(key: 'qty' | 'shelves', delta: number) {
		const [min, max] = key === 'qty' ? [1, 50] : [rule.shelves!.min, rule.shelves!.max];
		spec[key] = Math.min(max, Math.max(min, spec[key] + delta));
	}

	const woods = Object.entries(PRICING.wood) as [WoodId, (typeof PRICING.wood)[WoodId]][];
	const profiles = Object.entries(PRICING.profile) as [ProfileId, (typeof PRICING.profile)[ProfileId]][];
	const finishes = Object.entries(PRICING.finish) as [FinishId, (typeof PRICING.finish)[FinishId]][];
	const thicknesses: Thickness[] = [30, 40, 60];
	const color = $derived(frameColors.find((c) => c.id === spec.frameColor) ?? frameColors[0]);

	// Цена двумя неразрывными частями: длинная вилка переносится после тире, а не вылезает за край
	const priceParts = $derived(
		est.low === est.high ? [rub(est.low)] : [`${rub(est.low).replace('\u00A0₽', '')}\u00A0–`, rub(est.high)]
	);

	// Для экранных дикторов: озвучиваем цену, когда человек перестал двигать ползунок
	let announced = $state('');
	$effect(() => {
		const text = `Предварительная цена: от ${rub(est.low)} до ${rub(est.high)}`;
		const id = setTimeout(() => (announced = text), 700);
		return () => clearTimeout(id);
	});

	// Заявка
	let name = $state('');
	let phone = $state('');
	let comment = $state('');
	let errors = $state<{ name?: string; phone?: string }>({});
	let status = $state<'idle' | 'sending' | 'sent' | 'failed'>('idle');
	let nameEl = $state<HTMLInputElement>();
	let phoneEl = $state<HTMLInputElement>();
	let doneEl = $state<HTMLHeadingElement>();

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (status === 'sending') return;
		errors = {};
		if (name.trim().length < 2) errors.name = 'Напишите, как к вам обращаться';
		if (phone.replace(/\D/g, '').length < 10) errors.phone = 'Укажите телефон с кодом, например +7\u00A0926\u00A0000-00-00';
		if (errors.name) return nameEl?.focus();
		if (errors.phone) return phoneEl?.focus();

		status = 'sending';
		const payload = {
			name: name.trim(),
			phone: phone.trim(),
			comment: comment.trim(),
			spec: describe(spec),
			price: `${rub(est.low)} – ${rub(est.high)}`,
			breakdown: est.lines.map((l) => `${l.label} (${l.detail}): ${rub(l.sum)}`)
		};
		try {
			if (site.leadEndpoint) {
				const res = await fetch(site.leadEndpoint, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(payload)
				});
				if (!res.ok) throw new Error(String(res.status));
			} else {
				await new Promise((r) => setTimeout(r, 500));
			}
			status = 'sent';
			await tick();
			doneEl?.focus();
		} catch {
			status = 'failed';
		}
	}

	async function again() {
		status = 'idle';
		await tick();
		nameEl?.focus();
	}
</script>

<fieldset class="what">
	<legend>Что делаем</legend>
	<div class="kinds">
		{#each previews as p (p.id)}
			<label class="tile">
				<input type="radio" name="product" value={p.id} checked={spec.product === p.id} onchange={() => setProduct(p.id)} />
				<span class="tile__in">
					<span class="kind"><Model spec={p.spec} mini /></span>
					<b>{p.label}</b>
				</span>
			</label>
		{/each}
	</div>
</fieldset>

<div class="calc">
	<div class="controls">
		<fieldset>
			<legend>Размер</legend>
			<div class="chips presets">
				{#each rule.presets as p (spec.product + p.label)}
					<button class="chip" type="button" aria-pressed={isPreset(p.size)} onclick={() => Object.assign(spec, p.size)}>{p.label}</button>
				{/each}
			</div>
			<div class="dims">
				{#each rule.dims as d (spec.product + d.key)}
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<div
						class="dim"
						onpointerenter={() => (active = d.key)}
						onpointerleave={() => (active = null)}
						onfocusin={() => (active = d.key)}
						onfocusout={() => (active = null)}
					>
						<label for="dim-{d.key}">{d.label}</label>
						<div class="stepper">
							<button type="button" onclick={() => nudge(d.key, -1)} disabled={spec[d.key] <= d.min} aria-label="{d.label}: меньше">−</button>
							<span class="value">
								<input
									id="dim-{d.key}"
									class="num"
									type="text"
									inputmode="numeric"
									autocomplete="off"
									value={spec[d.key]}
									onchange={(e) => commitDim(d.key, e.currentTarget)}
									onfocus={(e) => e.currentTarget.select()}
									aria-describedby="dim-{d.key}-hint"
								/>
								<span aria-hidden="true">мм</span>
							</span>
							<button type="button" onclick={() => nudge(d.key, 1)} disabled={spec[d.key] >= d.max} aria-label="{d.label}: больше">+</button>
						</div>
						<div class="slide">
							<input
								class="range"
								type="range"
								min={d.min}
								max={d.max}
								step={d.step}
								bind:value={spec[d.key]}
								style:--fill="{((spec[d.key] - d.min) / (d.max - d.min)) * 100}%"
								aria-label="{d.label}, ползунок"
								aria-valuetext="{spec[d.key]} мм"
							/>
							<span class="ends num" aria-hidden="true"><i>{d.min}</i><i>{d.max}</i></span>
							<span class="sr-only" id="dim-{d.key}-hint">От {d.min} до {d.max} миллиметров</span>
						</div>
					</div>
				{/each}
				{#if rule.shelves}
					<div class="dim dim--count">
						<span id="shelves-label">Полок</span>
						<div class="stepper" role="group" aria-labelledby="shelves-label">
							<button type="button" onclick={() => step('shelves', -1)} disabled={spec.shelves <= rule.shelves.min} aria-label="Меньше полок">−</button>
							<output class="value num" aria-live="polite">{spec.shelves}</output>
							<button type="button" onclick={() => step('shelves', 1)} disabled={spec.shelves >= rule.shelves.max} aria-label="Больше полок">+</button>
						</div>
					</div>
				{/if}
			</div>
			{#if spec.product === 'stool'}
				<div class="checks">
					<label class="check"><input type="checkbox" bind:checked={spec.softSeat} /><span>Мягкое сиденье <small class="num">+{rub(optionCost('softSeat'))}</small></span></label>
					<label class="check"><input type="checkbox" bind:checked={spec.back} /><span>Спинка <small class="num">+{rub(optionCost('back'))}</small></span></label>
				</div>
			{/if}
		</fieldset>

		<fieldset>
			<legend>{rule.woodPart}</legend>
			<div class="tiles">
				{#each woods as [id, w] (id)}
					<label class="tile">
						<input type="radio" name="wood" value={id} bind:group={spec.wood} />
						<span class="tile__in">
							<i class="swatch" style:background-image="url({woodImage[id]})" style:background-color={w.tone}></i>
							<b>{w.label}</b>
							<small class="num">{spec.wood === id ? 'выбрано' : delta({ wood: id })}</small>
						</span>
					</label>
				{/each}
			</div>
			<p class="sub" id="thickness-label">Толщина</p>
			<div class="tiles tiles--3" role="radiogroup" aria-labelledby="thickness-label">
				{#each thicknesses as t (t)}
					<label class="tile">
						<input type="radio" name="thickness" value={t} bind:group={spec.thickness} />
						<span class="tile__in">
							<span class="edge"><i style:height="{t * 0.75}px" style:background-image="url({woodImage[spec.wood === 'resin' ? 'slab' : spec.wood]})"></i></span>
							<b class="num">{t}&nbsp;мм</b>
							<small class="num">{spec.thickness === t ? 'выбрано' : delta({ thickness: t })}</small>
						</span>
					</label>
				{/each}
			</div>
			<p class="sub" id="finish-label">Покрытие</p>
			<div class="chips" role="radiogroup" aria-labelledby="finish-label">
				{#each finishes as [id, f] (id)}
					<label class="chip">
						<input type="radio" name="finish" value={id} bind:group={spec.finish} />
						<span>{f.label}</span>
					</label>
				{/each}
			</div>
		</fieldset>

		<fieldset>
			<legend>Каркас</legend>
			<p class="sub sub--first" id="profile-label">Труба</p>
			<div class="tiles tiles--3" role="radiogroup" aria-labelledby="profile-label">
				{#each profiles as [id, p] (id)}
					<label class="tile">
						<input type="radio" name="profile" value={id} bind:group={spec.profile} />
						<span class="tile__in">
							<span class="edge"><i class="tube" style:width="{p.mm * 0.8}px" style:height="{p.mm * 0.8}px" style:border-color={color.hex}></i></span>
							<b class="num">{p.label}</b>
							<small class="num">{spec.profile === id ? 'выбрано' : delta({ profile: id })}</small>
						</span>
					</label>
				{/each}
			</div>
			<p class="sub" id="color-label">Цвет, на цену не влияет</p>
			<div class="chips" role="radiogroup" aria-labelledby="color-label">
				{#each frameColors as c (c.id)}
					<label class="chip">
						<input type="radio" name="frameColor" value={c.id} bind:group={spec.frameColor} />
						<span><i class="dot" style:background={c.hex}></i>{c.label}</span>
					</label>
				{/each}
			</div>
		</fieldset>

		<fieldset class="count">
			<legend id="qty-label">Сколько штук</legend>
			<div class="stepper" role="group" aria-labelledby="qty-label">
				<button type="button" onclick={() => step('qty', -1)} disabled={spec.qty <= 1} aria-label="Меньше">−</button>
				<output class="value num" aria-live="polite">{spec.qty}</output>
				<button type="button" onclick={() => step('qty', 1)} disabled={spec.qty >= 50} aria-label="Больше">+</button>
			</div>
			<p class="deal">
				{#if est.discount > 0}
					Скидка {Math.round(est.discount * 100)}&nbsp;%
				{:else}
					От {PRICING.qtyDiscount[1].from}&nbsp;штук скидка {Math.round((1 - PRICING.qtyDiscount[1].k) * 100)}&nbsp;%
				{/if}
			</p>
		</fieldset>
	</div>

	<div class="result">
		<div class="view"><Model {spec} {active} /></div>
		<div class="sum">
			<p class="price__label">Предварительная цена{spec.qty > 1 ? ` за ${spec.qty}\u00A0шт.` : ''}</p>
			<p class="price__value num">
				{#each priceParts as part, i (i)}<span>{part}</span>{' '}{/each}
			</p>
			<p class="sr-only" aria-live="polite">{announced}</p>
			<a class="btn go" href="#zayavka">Оставить заявку</a>
			<details class="lines">
				<summary>Из чего складывается цена</summary>
				<dl>
					{#each est.lines as l (l.label)}
						<div>
							<dt>{l.label}<small>{l.detail}</small></dt>
							<dd class="num">{rub(l.sum)}</dd>
						</div>
					{/each}
					{#if spec.qty > 1}
						<div class="lines__total">
							<dt>
								Всего за {spec.qty}&nbsp;шт.<small
									>{rub(est.unit)} × {spec.qty}{est.discount > 0 ? `, скидка ${Math.round(est.discount * 100)}\u00A0%` : ''}</small
								>
							</dt>
							<dd class="num">{rub(est.total)}</dd>
						</div>
					{/if}
				</dl>
			</details>
		</div>
	</div>

	<div class="bar on-dark">
		<p class="num">
			<small>Предварительно</small>{#each priceParts as part, i (i)}<span>{part}</span>{' '}{/each}
		</p>
		<a class="btn" href="#zayavka">К заявке</a>
	</div>
</div>

<div class="lead" id="zayavka">
	{#if status === 'sent'}
		<div class="done">
			<h3 tabindex="-1" bind:this={doneEl}>Расчёт отправлен</h3>
			<p>Перезвоним по номеру {phone} и уточним детали. Размеры и материалы приложены к заявке.</p>
			{#if site.demo && !site.leadEndpoint}
				<p class="demo">Демо-режим: отправка заявок ещё не подключена, эти данные никуда не ушли.</p>
			{/if}
			<button class="btn btn--ghost" type="button" onclick={again}>Посчитать ещё</button>
		</div>
	{:else}
		<form onsubmit={submit} novalidate>
			<div class="lead__head">
				<h3>Отправить расчёт менеджеру</h3>
			</div>
			<div class="lead__fields">
				<div class="f">
					<label for="lead-name">Имя</label>
					<input
						id="lead-name"
						class="field"
						type="text"
						autocomplete="given-name"
						bind:value={name}
						bind:this={nameEl}
						aria-invalid={errors.name ? 'true' : undefined}
						aria-describedby={errors.name ? 'lead-name-err' : undefined}
					/>
					{#if errors.name}<p class="err" id="lead-name-err">{errors.name}</p>{/if}
				</div>
				<div class="f">
					<label for="lead-phone">Телефон</label>
					<input
						id="lead-phone"
						class="field"
						type="tel"
						inputmode="tel"
						autocomplete="tel"
						placeholder="+7"
						bind:value={phone}
						bind:this={phoneEl}
						aria-invalid={errors.phone ? 'true' : undefined}
						aria-describedby={errors.phone ? 'lead-phone-err' : undefined}
					/>
					{#if errors.phone}<p class="err" id="lead-phone-err">{errors.phone}</p>{/if}
				</div>
				<div class="f f--wide">
					<label for="lead-comment">Комментарий <span>необязательно</span></label>
					<textarea
						id="lead-comment"
						class="field"
						rows="2"
						bind:value={comment}
						placeholder="Например: нужна полка под столешницей, доставка в Химки"
					></textarea>
				</div>
			</div>
			<div class="lead__foot">
				<button class="btn" type="submit" disabled={status === 'sending'}>
					{status === 'sending' ? 'Отправляем…' : 'Отправить расчёт'}
				</button>
				<p class="consent">Нажимая кнопку, вы соглашаетесь на обработку персональных данных.</p>
			</div>
			{#if status === 'failed'}
				<p class="err" role="alert">
					Не получилось отправить. Проверьте интернет и нажмите ещё раз или позвоните: <a
						class="link"
						href={site.phoneHref}>{site.phone}</a
					>.
				</p>
			{/if}
		</form>
	{/if}
</div>

<style>
	.calc {
		margin-top: 40px;
	}
	/* На телефоне модель прилипает к верху: видно, что меняется */
	@media (max-width: 959.98px) {
		.calc {
			display: flex;
			flex-direction: column;
		}
		.result {
			display: contents;
		}
		.view {
			order: -1;
			margin: 0 calc(-1 * var(--gutter)) 28px;
			--model-h: clamp(200px, 27svh, 260px);
		}
		/* цена и так видна в нижней полосе */
		.sum > p:not(.sr-only) {
			display: none;
		}
		/* поле в фокусе не прячется под моделью */
		.controls :is(input, button) {
			scroll-margin-top: calc(clamp(200px, 27svh, 260px) + 24px);
		}
		.bar {
			order: 2;
			margin-top: 24px;
		}
	}
	@media (max-width: 959.98px) and (min-height: 600px) {
		.view {
			position: sticky;
			top: 0;
			z-index: 4;
			box-shadow: 0 10px 18px -8px rgb(0 0 0 / 0.6);
		}
	}
	@media (min-width: 960px) {
		.calc {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr);
			gap: 56px;
			align-items: start;
		}
		.result {
			position: sticky;
			top: 20px;
		}
		.bar {
			display: none !important;
		}
	}

	fieldset {
		border: 0;
		padding: 0;
		margin: 0 0 44px;
		min-width: 0;
	}
	.what {
		margin: clamp(28px, 4vw, 48px) 0 0;
	}
	legend {
		padding: 0;
		margin-bottom: 16px;
		font-family: var(--font-display);
		font-weight: 900;
		font-size: 1.9rem;
		line-height: 1.1;
		text-transform: uppercase;
	}
	.sub {
		margin: 26px 0 10px;
		font-weight: 600;
	}
	.sub--first {
		margin-top: 0;
	}

	/* Плитка: светлая бирка с образцом, выбранная — горчичная с галочкой */
	.kinds,
	.tiles {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 8px;
	}
	.kinds > *,
	.tiles > * {
		grid-column: span 2;
	}
	.kinds > :nth-child(n + 4),
	.tiles:not(.tiles--3) > :nth-child(n + 4) {
		grid-column: span 3;
	}
	@media (min-width: 720px) {
		.kinds {
			grid-template-columns: repeat(5, minmax(0, 1fr));
			gap: 12px;
		}
		.kinds > :nth-child(n) {
			grid-column: auto;
		}
	}
	.tile {
		position: relative;
		display: block;
		cursor: pointer;
	}
	.tile input,
	.chip input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.tile__in {
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100%;
		padding: 6px 6px 10px;
		background: #dedbd5;
		color: var(--color-text);
		line-height: 1.2;
		transition: background-color 0.15s ease;
	}
	.tile b {
		padding: 8px 6px 0;
		font-weight: 700;
		hyphens: auto;
	}
	.tile small {
		margin-top: auto;
		padding: 3px 6px 0;
		font-size: 0.88rem;
		color: #3d3c39;
	}
	.tile input:checked + .tile__in {
		background: var(--color-accent);
		box-shadow: 0 0 0 3px var(--color-accent);
	}
	.tile input:checked + .tile__in small {
		color: var(--color-on-accent);
	}
	.tile input:checked + .tile__in::after {
		content: '';
		position: absolute;
		top: 0;
		right: 0;
		width: 26px;
		height: 26px;
		background: var(--color-dark-2)
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23c9a84c' stroke-width='3.5' stroke-linecap='square'%3E%3Cpath d='m5 12.5 4.5 4.5L19 7.5'/%3E%3C/svg%3E")
			center / 18px no-repeat;
	}
	.tile input:focus-visible + .tile__in,
	.chip input:focus-visible + span,
	.chip:focus-visible {
		outline: 3px solid var(--color-on-dark);
		outline-offset: 4px;
	}
	@media (hover: hover) {
		.tile:hover input:not(:checked) + .tile__in {
			background: #f6f3ed;
		}
	}
	.kind {
		display: block;
		height: clamp(76px, 11cqw, 132px);
	}
	.kinds b {
		text-align: center;
		padding-inline: 0;
	}
	.swatch {
		display: block;
		height: 62px;
		background-size: 520px auto;
		background-position: 20% center;
	}
	/* срез доски и сечение трубы: варианты в одном масштабе друг к другу */
	.edge {
		display: flex;
		align-items: flex-end;
		height: 50px;
	}
	.edge i {
		width: 100%;
		background-size: 420px auto;
		box-shadow: inset 0 0 0 1px rgb(30 14 4 / 0.35);
	}
	.edge .tube {
		margin-inline: 6px;
		border: 5px solid;
		background: #8d8a84;
		box-shadow: 0 0 0 1px rgb(0 0 0 / 0.4);
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.chip {
		position: relative;
		cursor: pointer;
	}
	.chip > span,
	button.chip {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 46px;
		padding: 8px 14px;
		border: 1.5px solid var(--color-steel-line);
		background: transparent;
		color: var(--color-on-dark);
		line-height: 1.2;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			color 0.15s ease;
	}
	.chip input:checked + span,
	.chip[aria-pressed='true'] {
		background: var(--color-accent);
		border-color: var(--color-accent);
		color: var(--color-on-accent);
		font-weight: 600;
	}
	@media (hover: hover) {
		.chip:hover input:not(:checked) + span,
		button.chip:hover:not([aria-pressed='true']) {
			border-color: var(--color-on-dark);
		}
	}
	.dot {
		flex-shrink: 0;
		width: 20px;
		height: 20px;
		box-shadow: 0 0 0 1px rgb(255 255 255 / 0.55);
	}

	.presets {
		margin-bottom: 22px;
	}
	.dims {
		display: grid;
		gap: 22px;
	}
	.dim {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 2px 16px;
	}
	.dim > label,
	.dim > span:first-child {
		font-weight: 600;
		font-size: 1.1rem;
	}
	.slide {
		grid-column: 1 / -1;
	}
	.ends {
		display: flex;
		justify-content: space-between;
		margin-top: -6px;
		color: var(--color-on-dark-muted);
		font-size: 0.86rem;
	}
	.ends i {
		font-style: normal;
	}

	.range {
		-webkit-appearance: none;
		appearance: none;
		display: block;
		width: 100%;
		height: 44px;
		background: transparent;
		cursor: pointer;
		touch-action: pan-y;
	}
	.range::-webkit-slider-runnable-track {
		height: 10px;
		background: linear-gradient(var(--color-accent), var(--color-accent)) left / var(--fill) 100% no-repeat #0e1011;
		box-shadow: 0 0 0 1px var(--color-steel-line-soft);
	}
	.range::-moz-range-track {
		height: 10px;
		background: #0e1011;
		box-shadow: 0 0 0 1px var(--color-steel-line-soft);
	}
	.range::-moz-range-progress {
		height: 10px;
		background: var(--color-accent);
	}
	.range::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: 26px;
		height: 36px;
		margin-top: -13px;
		border: 3px solid var(--color-dark-2);
		background: var(--color-on-dark);
	}
	.range::-moz-range-thumb {
		width: 20px;
		height: 30px;
		border: 3px solid var(--color-dark-2);
		border-radius: 0;
		background: var(--color-on-dark);
	}
	.range:focus-visible {
		outline: 3px solid var(--color-on-dark);
		outline-offset: 2px;
	}

	.field {
		width: 100%;
		min-height: 46px;
		padding: 8px 12px;
		border: 1.5px solid var(--color-steel-line);
		border-radius: 0;
		background: transparent;
		color: var(--color-on-dark);
		font: inherit;
		font-size: 16px;
	}
	.field::placeholder {
		color: #9aa4a2;
	}
	.field:focus-visible {
		outline: 3px solid var(--color-accent);
		outline-offset: 2px;
		border-color: var(--color-on-dark);
	}
	.field[aria-invalid='true'] {
		border-color: #f0a3a3;
	}
	textarea.field {
		resize: vertical;
		min-height: 76px;
	}

	.stepper {
		display: inline-flex;
		align-items: stretch;
		border: 1.5px solid var(--color-steel-line);
	}
	.stepper button {
		width: 46px;
		height: 46px;
		color: var(--color-on-dark);
		font-size: 1.5rem;
		line-height: 1;
		cursor: pointer;
	}
	.stepper button:disabled {
		opacity: 0.35;
		cursor: default;
	}
	.stepper button:focus-visible {
		outline: 3px solid var(--color-accent);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.stepper button:hover:not(:disabled) {
			background: var(--color-dark-2);
		}
	}
	.value {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		min-width: 64px;
		border-inline: 1.5px solid var(--color-steel-line);
		font-weight: 700;
	}
	.value input {
		width: 3.4rem;
		height: 100%;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 18px;
		text-align: right;
		outline: none;
	}
	.value > span {
		padding-inline-end: 10px;
		color: var(--color-on-dark-muted);
		font-weight: 400;
	}
	.value:focus-within {
		outline: 3px solid var(--color-accent);
		outline-offset: 2px;
	}

	.checks {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 28px;
		margin-top: 22px;
	}
	.check {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		cursor: pointer;
	}
	.check small {
		margin-inline-start: 4px;
		color: var(--color-on-dark-muted);
		font-size: 0.88rem;
	}
	.check input {
		width: 24px;
		height: 24px;
		accent-color: var(--color-accent);
	}
	.count {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 20px;
		margin-bottom: 0;
	}
	.count legend {
		float: left;
		width: 100%;
	}
	.deal {
		color: var(--color-on-dark-muted);
	}

	.sum {
		container-type: inline-size;
		padding-top: 20px;
	}
	.price__label {
		color: var(--color-on-dark-muted);
	}
	.price__value {
		font-family: var(--font-display);
		font-weight: 900;
		/* размер от ширины колонки: обычная вилка встаёт в одну строку и на 320px */
		font-size: clamp(1.75rem, 10.6cqi, 3.9rem);
		line-height: 1.05;
		color: var(--color-accent);
	}
	.price__value span,
	.bar p span {
		white-space: nowrap;
	}
	.lines__total dt,
	.lines__total dd {
		font-weight: 700;
		color: var(--color-accent);
	}
	.go {
		width: 100%;
		margin-top: 16px;
	}
	@media (max-width: 959.98px) {
		.go {
			display: none;
		}
	}
	.lines {
		margin-top: 12px;
	}
	.lines summary {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		font-weight: 600;
		cursor: pointer;
		list-style: none;
		text-decoration: underline;
		text-decoration-thickness: from-font;
		text-underline-offset: 0.2em;
	}
	.lines summary::-webkit-details-marker {
		display: none;
	}
	.lines summary::after {
		content: '';
		width: 9px;
		height: 9px;
		margin-top: -5px;
		border: solid currentColor;
		border-width: 0 2px 2px 0;
		rotate: 45deg;
	}
	.lines[open] summary::after {
		margin-top: 5px;
		rotate: 225deg;
	}
	.lines dl > div {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 16px;
		padding: 10px 0;
		border-bottom: 1px solid var(--color-steel-line-soft);
	}
	.lines dt small {
		display: block;
		color: var(--color-on-dark-muted);
		font-size: 0.86rem;
	}
	.lines dd {
		white-space: nowrap;
		font-weight: 600;
	}

	.bar {
		position: sticky;
		bottom: 0;
		z-index: 5;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-inline: calc(-1 * var(--gutter));
		padding: 10px var(--gutter) calc(10px + env(safe-area-inset-bottom));
		background: var(--color-dark-2);
		border-top: 1px solid var(--color-steel-line-soft);
	}
	.bar p {
		font-family: var(--font-display);
		font-weight: 800;
		font-size: clamp(1.15rem, 5.4vw, 1.45rem);
		line-height: 1.1;
		color: var(--color-accent);
		min-width: 0;
	}
	.bar small {
		display: block;
		font-family: var(--font-sans);
		font-weight: 400;
		font-size: 0.8rem;
		color: var(--color-on-dark-muted);
	}
	.bar .btn {
		flex: none;
		white-space: nowrap;
		min-height: 46px;
		padding-inline: 16px 18px;
		font-size: 1.1rem;
	}

	.lead {
		margin-top: 48px;
		padding-top: 32px;
		border-top: 2px solid var(--color-on-dark);
		scroll-margin-top: 24px;
	}
	.lead h3 {
		font-size: clamp(1.6rem, 3vw, 2.1rem);
	}
	.lead__fields {
		display: grid;
		gap: 16px;
		margin-top: 24px;
		grid-template-columns: minmax(0, 1fr);
	}
	@media (min-width: 720px) {
		.lead__fields {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.f--wide {
			grid-column: 1 / -1;
		}
	}
	.f label {
		display: block;
		margin-bottom: 6px;
	}
	.f label span {
		color: var(--color-on-dark-muted);
		font-size: 0.86rem;
	}
	.err {
		margin-top: 6px;
		color: var(--color-danger-on-dark);
		font-size: 0.94rem;
	}
	.lead__foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 16px 24px;
		margin-top: 24px;
	}
	.lead__foot .btn {
		min-width: 13rem;
	}
	.done h3:focus-visible {
		outline-offset: 6px;
	}
	.consent {
		flex: 1 1 260px;
		color: var(--color-on-dark-muted);
		font-size: 0.86rem;
	}
	.done p {
		margin-top: 12px;
		max-width: 70ch;
	}
	.done .demo {
		padding: 10px 14px;
		border: 1.5px dashed var(--color-accent);
		color: var(--color-accent);
	}
	.done .btn {
		margin-top: 20px;
	}
</style>
