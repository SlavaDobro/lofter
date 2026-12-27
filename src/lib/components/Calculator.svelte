<script lang="ts">
	import { tick } from 'svelte';
	import Drawing from './Drawing.svelte';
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

	function step(key: 'qty' | 'shelves', delta: number) {
		const [min, max] = key === 'qty' ? [1, 50] : [rule.shelves!.min, rule.shelves!.max];
		spec[key] = Math.min(max, Math.max(min, spec[key] + delta));
	}

	const woods = Object.entries(PRICING.wood) as [WoodId, (typeof PRICING.wood)[WoodId]][];
	const profiles = Object.entries(PRICING.profile) as [ProfileId, (typeof PRICING.profile)[ProfileId]][];
	const finishes = Object.entries(PRICING.finish) as [FinishId, (typeof PRICING.finish)[FinishId]][];
	const thicknesses: Thickness[] = [30, 40, 60];

	// Цена двумя неразрывными частями: длинная вилка переносится после тире, а не вылезает за край
	const priceParts = $derived(
		est.low === est.high ? [rub(est.low)] : [`${rub(est.low).replace('\u00A0₽', '')}\u00A0–`, rub(est.high)]
	);
	const priceText = $derived(priceParts.join(' '));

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

<div class="calc">
	<div class="controls">
		<fieldset>
			<legend>Изделие</legend>
			<div class="chips">
				{#each PRODUCTS as p (p.id)}
					<label class="chip">
						<input
							type="radio"
							name="product"
							value={p.id}
							checked={spec.product === p.id}
							onchange={() => setProduct(p.id)}
						/>
						<span>{p.label}</span>
					</label>
				{/each}
			</div>
		</fieldset>

		<fieldset>
			<legend>Размеры, мм</legend>
			<div class="dims">
				{#each rule.dims as d (spec.product + d.key)}
					<div class="dim">
						<label for="dim-{d.key}">{d.label}</label>
						<input
							class="range"
							type="range"
							min={d.min}
							max={d.max}
							step={d.step}
							bind:value={spec[d.key]}
							aria-label="{d.label}, ползунок"
						/>
						<input
							id="dim-{d.key}"
							class="field num"
							type="text"
							inputmode="numeric"
							autocomplete="off"
							value={spec[d.key]}
							onchange={(e) => commitDim(d.key, e.currentTarget)}
							onfocus={(e) => e.currentTarget.select()}
							aria-describedby="dim-{d.key}-hint"
						/>
						<span class="hint num" id="dim-{d.key}-hint">{d.min}–{d.max}</span>
					</div>
				{/each}
				{#if rule.shelves}
					<div class="dim dim--stepper">
						<span id="shelves-label">Полок</span>
						<div class="stepper" role="group" aria-labelledby="shelves-label">
							<button
								type="button"
								onclick={() => step('shelves', -1)}
								disabled={spec.shelves <= rule.shelves.min}
								aria-label="Меньше полок">−</button
							>
							<output class="num" aria-live="polite">{spec.shelves}</output>
							<button
								type="button"
								onclick={() => step('shelves', 1)}
								disabled={spec.shelves >= rule.shelves.max}
								aria-label="Больше полок">+</button
							>
						</div>
					</div>
				{/if}
			</div>
			{#if spec.product === 'stool'}
				<div class="checks">
					<label class="check"><input type="checkbox" bind:checked={spec.softSeat} /><span>Мягкое сиденье</span></label>
					<label class="check"><input type="checkbox" bind:checked={spec.back} /><span>Спинка</span></label>
				</div>
			{/if}
		</fieldset>

		<fieldset>
			<legend>{rule.woodPart}</legend>
			<div class="chips">
				{#each woods as [id, w] (id)}
					<label class="chip">
						<input type="radio" name="wood" value={id} bind:group={spec.wood} />
						<span><i class="dot" style:background={w.tone}></i>{w.label}</span>
					</label>
				{/each}
			</div>
			<p class="sub" id="thickness-label">Толщина, мм</p>
			<div class="chips" role="radiogroup" aria-labelledby="thickness-label">
				{#each thicknesses as t (t)}
					<label class="chip chip--sm">
						<input type="radio" name="thickness" value={t} bind:group={spec.thickness} />
						<span class="num">{t}</span>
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
			<div class="chips">
				{#each profiles as [id, p] (id)}
					<label class="chip">
						<input type="radio" name="profile" value={id} bind:group={spec.profile} />
						<span>{p.label}<small>{p.hint}</small></span>
					</label>
				{/each}
			</div>
			<p class="sub" id="color-label">
				Цвет: {frameColors.find((c) => c.id === spec.frameColor)?.label.toLowerCase()}
			</p>
			<div class="swatches" role="radiogroup" aria-labelledby="color-label">
				{#each frameColors as c (c.id)}
					<label class="swatch" title={c.label}>
						<input type="radio" name="frameColor" value={c.id} bind:group={spec.frameColor} />
						<span style:background={c.hex}></span>
						<b class="sr-only">{c.label}</b>
					</label>
				{/each}
			</div>
		</fieldset>

		<fieldset>
			<legend id="qty-label">Количество</legend>
			<div class="stepper" role="group" aria-labelledby="qty-label">
				<button type="button" onclick={() => step('qty', -1)} disabled={spec.qty <= 1} aria-label="Меньше"
					>−</button
				>
				<output class="num" aria-live="polite">{spec.qty}</output>
				<button type="button" onclick={() => step('qty', 1)} disabled={spec.qty >= 50} aria-label="Больше"
					>+</button
				>
			</div>
			{#if est.discount > 0}
				<p class="sub">Скидка за количество: {Math.round(est.discount * 100)}&nbsp;%</p>
			{/if}
		</fieldset>
	</div>

	<div class="result">
		<Drawing {spec} />
		<div class="price">
			<p class="price__label">Предварительная цена{spec.qty > 1 ? ` за ${spec.qty}\u00A0шт.` : ''}</p>
			<p class="price__value num">
				{#each priceParts as part, i (i)}<span>{part}</span>{' '}{/each}
			</p>
			<p class="sr-only" aria-live="polite">{announced}</p>
		</div>
		<dl class="lines">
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
							>{rub(est.unit)} × {spec.qty}{est.discount > 0
								? `, скидка ${Math.round(est.discount * 100)}\u00A0%`
								: ''}</small
						>
					</dt>
					<dd class="num">{rub(est.total)}</dd>
				</div>
			{/if}
		</dl>
		<p class="note">
			Считаем по средним расценкам, без доставки. Точную сумму назовём, когда согласуем эскиз.
		</p>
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
			<p>Перезвоним по номеру {phone} и уточним детали. К заявке приложили параметры: {describe(spec)}.</p>
			{#if site.demo && !site.leadEndpoint}
				<p class="demo">Демо-режим: отправка заявок ещё не подключена, эти данные никуда не ушли.</p>
			{/if}
			<button class="btn btn--ghost" type="button" onclick={again}>Посчитать ещё</button>
		</div>
	{:else}
		<form onsubmit={submit} novalidate>
			<div class="lead__head">
				<h3>Отправить расчёт менеджеру</h3>
				<p>{describe(spec)}. Предварительно {priceText}.</p>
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
		display: grid;
		gap: 32px;
		grid-template-columns: minmax(0, 1fr);
	}
	@media (min-width: 960px) {
		.calc {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
			gap: 56px;
			align-items: start;
		}
		.result {
			position: sticky;
			top: 24px;
			order: 2;
		}
		.bar {
			display: none !important;
		}
	}
	@media (max-width: 959.98px) {
		.result {
			order: -1;
		}
	}

	fieldset {
		border: 0;
		padding: 0;
		margin: 0 0 32px;
		min-width: 0;
	}
	legend {
		padding: 0;
		margin-bottom: 14px;
		font-family: var(--font-display);
		font-weight: 900;
		font-size: 1.8rem;
		line-height: 1.1;
		text-transform: uppercase;
		color: var(--color-accent);
	}
	.sub {
		margin: 18px 0 10px;
		color: var(--color-on-dark-muted);
		font-size: 0.94rem;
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
	.chip input,
	.swatch input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.chip > span {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 46px;
		padding: 8px 16px;
		border: 1.5px solid var(--color-steel-line);
		color: var(--color-on-dark);
		line-height: 1.2;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			color 0.15s ease;
	}
	.chip--sm > span {
		min-width: 58px;
		justify-content: center;
	}
	.chip small {
		color: var(--color-on-dark-muted);
		font-size: 0.82rem;
	}
	.chip input:checked + span {
		background: var(--color-accent);
		border-color: var(--color-accent);
		color: var(--color-on-accent);
		font-weight: 600;
	}
	.chip input:checked + span small {
		color: inherit;
	}
	.chip input:focus-visible + span,
	.swatch input:focus-visible + span {
		outline: 3px solid var(--color-on-dark);
		outline-offset: 3px;
	}
	@media (hover: hover) {
		.chip:hover input:not(:checked) + span {
			border-color: var(--color-on-dark);
		}
	}
	.dot {
		flex-shrink: 0;
		width: 14px;
		height: 14px;
		border-radius: 50%;
		box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.25);
	}

	.dims {
		display: grid;
		gap: 16px;
	}
	.dim {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 96px;
		grid-template-areas: 'label hint' 'range field';
		align-items: center;
		column-gap: 16px;
		row-gap: 4px;
	}
	.dim > label,
	.dim > span:first-child {
		grid-area: label;
	}
	.dim .hint {
		grid-area: hint;
		justify-self: end;
		color: var(--color-on-dark-muted);
		font-size: 0.82rem;
	}
	.dim .range {
		grid-area: range;
	}
	.dim .field {
		grid-area: field;
		text-align: center;
	}
	.dim--stepper {
		grid-template-areas: 'label field';
	}
	.dim--stepper .stepper {
		grid-area: field;
		justify-self: end;
	}

	.range {
		-webkit-appearance: none;
		appearance: none;
		width: 100%;
		height: 44px;
		background: transparent;
		cursor: pointer;
		touch-action: pan-y;
	}
	.range::-webkit-slider-runnable-track {
		height: 6px;
		background: var(--color-dark-2);
		box-shadow: 0 1px 0 var(--color-steel-line);
	}
	.range::-moz-range-track {
		height: 6px;
		background: var(--color-dark-2);
		box-shadow: 0 1px 0 var(--color-steel-line);
	}
	.range::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: 22px;
		height: 34px;
		margin-top: -14px;
		border: 0;
		background: var(--color-accent);
	}
	.range::-moz-range-thumb {
		width: 22px;
		height: 34px;
		border: 0;
		border-radius: 0;
		background: var(--color-accent);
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
		align-items: center;
		border: 1.5px solid var(--color-steel-line);
	}
	.stepper button {
		width: 46px;
		height: 46px;
		background: transparent;
		color: var(--color-on-dark);
		font-size: 1.4rem;
		line-height: 1;
		cursor: pointer;
		touch-action: manipulation;
	}
	.stepper button:disabled {
		opacity: 0.35;
		cursor: default;
	}
	.stepper button:focus-visible {
		outline: 3px solid var(--color-accent);
		outline-offset: 2px;
	}
	.stepper output {
		min-width: 44px;
		text-align: center;
		font-weight: 600;
	}

	.checks {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 24px;
		margin-top: 16px;
	}
	.check {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		cursor: pointer;
	}
	.check input {
		width: 22px;
		height: 22px;
		accent-color: var(--color-accent);
	}

	.swatches {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.swatch {
		position: relative;
		width: 46px;
		height: 46px;
		cursor: pointer;
	}
	.swatch > span {
		display: block;
		width: 100%;
		height: 100%;
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.35);
	}
	.swatch input:checked + span {
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.35),
			0 0 0 2px var(--color-dark),
			0 0 0 4px var(--color-accent);
	}

	.price {
		margin-top: 24px;
		container-type: inline-size;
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
	.lines {
		margin-top: 18px;
		border-top: 1px solid var(--color-steel-line-soft);
	}
	.lines > div {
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
	.note {
		margin-top: 14px;
		color: var(--color-on-dark-muted);
		font-size: 0.94rem;
		max-width: 46ch;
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
	.lead__head p {
		margin-top: 10px;
		max-width: 70ch;
		color: var(--color-on-dark-muted);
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
