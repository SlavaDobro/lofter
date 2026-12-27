<script lang="ts">
	/*
	  Объёмная модель изделия с размерами. Перестраивается по Spec, поворачивается пальцем, мышью или кнопкой.
	  mini — маленькая картинка для плиток выбора: без размеров и без поворота.
	*/
	import { prefersReducedMotion, Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { PRICING, productRule, type DimKey, type Spec, type WoodId } from '#lib/pricing.js';
	import { frameColors } from '#lib/site.js';
	import { at, build, draw, extents, shadow, view, type Pt, type Size } from '#lib/model3d.js';
	import pine from '#lib/assets/tex/wood-pine.webp';
	import ash from '#lib/assets/tex/wood-ash.webp';
	import oak from '#lib/assets/tex/wood-oak.webp';
	import slab from '#lib/assets/tex/wood-slab.webp';

	let { spec, active = null, mini = false }: { spec: Spec; active?: DimKey | null; mini?: boolean } = $props();

	const HOME = -0.52;
	const PITCH = 0.34;
	const LIMIT = 1.05;
	const files: Record<WoodId, string> = { pine, ash, oak, slab, resin: slab };

	let cw = $state(0);
	let ch = $state(0);
	let canvas = $state<HTMLCanvasElement>();
	let small: HTMLCanvasElement | undefined;
	let textures = $state.raw<Partial<Record<WoodId, HTMLImageElement>>>({});

	// Ползунок ведёт модель без задержки, а скачок (готовый размер, другое изделие) проходит плавно
	const target = $derived<Size>({ length: spec.length, depth: spec.depth, height: spec.height });
	// svelte-ignore state_referenced_locally
	const size = new Tween<Size>({ length: spec.length, depth: spec.depth, height: spec.height }, { duration: 0, easing: cubicOut });
	// svelte-ignore state_referenced_locally
	let last = target;
	$effect.pre(() => {
		const next = target;
		const jump = Math.max(...(['length', 'depth', 'height'] as const).map((k) => Math.abs(next[k] - last[k])));
		last = next;
		size.set(next, { duration: jump > 150 && !prefersReducedMotion.current ? 320 : 0 });
	});

	const yaw = new Tween(HOME, { duration: 0, easing: cubicOut });

	const boxes = $derived(build(spec, size.current));
	const rule = $derived(productRule(spec.product));

	// Масштаб наполовину привязан к самому большому изделию этого вида: маленький стол и выглядит меньше большого
	const g = $derived.by(() => {
		const s = size.current;
		const back = spec.product === 'stool' && spec.back ? 300 : 0;
		const max = (k: DimKey) => rule.dims.find((d) => d.key === k)?.max ?? s[k];
		const soft = (k: DimKey) => (mini ? s[k] : s[k] + (Math.max(max(k), s[k]) - s[k]) * 0.3);
		const pad = mini ? { x: 8, t: 8, b: 8 } : { x: cw < 480 ? 44 : 64, t: 22, b: cw < 480 ? 30 : 40 };
		const y = yaw.current;
		const corners = (v: ReturnType<typeof view>, L: number, D: number, H: number) => {
			const pts: Pt[] = [];
			for (const x of [0, L]) for (const h of [0, H]) for (const z of [0, D]) pts.push(at(v, x, h, z));
			return extents(pts);
		};
		const unit = corners(view(y, PITCH, 1), soft('length'), soft('depth'), soft('height') + back);
		const k = Math.max(
			0.001,
			Math.min((cw - 2 * pad.x) / (unit.x1 - unit.x0), (ch - pad.t - pad.b) / (unit.y1 - unit.y0))
		);
		const v = view(y, PITCH, k);
		const e = corners(v, s.length, s.depth, s.height + back);
		return {
			v,
			k,
			ox: cw / 2 - (e.x0 + e.x1) / 2,
			oy: pad.t + (ch - pad.t - pad.b) / 2 - (e.y0 + e.y1) / 2
		};
	});

	// Размерные линии: длина и глубина на полу, высота у переднего угла
	const dims = $derived.by(() => {
		if (mini || !cw) return [];
		const { length: L, depth: D, height: H } = size.current;
		const { v, k, ox, oy } = g;
		const off = 26 / k;
		const p = (x: number, y: number, z: number): Pt => {
			const q = at(v, x, y, z);
			return [q[0] + ox, q[1] + oy];
		};
		const left = v.g[0] > 0;
		const side = left ? -off : L + off;
		const far = left ? L + off * 0.8 : -off * 0.8;
		const all: { key: DimKey; a: Pt; b: Pt; ea: Pt; eb: Pt; dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }[] = [
			{ key: 'length', a: p(0, 0, -off), b: p(L, 0, -off), ea: p(0, 0, 0), eb: p(L, 0, 0), dx: 0, dy: 19, anchor: 'middle' },
			{
				key: 'depth',
				a: p(side, 0, 0),
				b: p(side, 0, D),
				ea: p(left ? 0 : L, 0, 0),
				eb: p(left ? 0 : L, 0, D),
				dx: left ? -7 : 7,
				dy: 15,
				anchor: left ? 'end' : 'start'
			},
			{ key: 'height', a: p(far, 0, 0), b: p(far, H, 0), ea: p(left ? L : 0, 0, 0), eb: p(left ? L : 0, H, 0), dx: left ? 9 : -9, dy: 5, anchor: left ? 'start' : 'end' }
		];
		return all.filter((d) => rule.dims.some((r) => r.key === d.key));
	});

	const paint = $derived({
		steel: frameColors.find((c) => c.id === spec.frameColor)?.hex ?? '#111111',
		wood: PRICING.wood[spec.wood].tone,
		soft: '#a8873a',
		texture: textures[spec.wood],
		finish: spec.wood === 'slab' ? ('slab' as const) : spec.wood === 'resin' ? ('resin' as const) : ('plain' as const)
	});

	$effect(() => {
		const id = spec.wood;
		if (textures[id]) return;
		const im = new Image();
		im.src = files[id];
		let live = true;
		im.decode().then(
			() => live && (textures = { ...textures, [id]: im }),
			() => {}
		);
		return () => (live = false);
	});

	$effect(() => {
		const el = canvas;
		if (!el || !cw || !ch) return;
		const [b, geo, col, w, h] = [boxes, g, paint, cw, ch];
		const id = requestAnimationFrame(() => {
			const dpr = Math.min(2, window.devicePixelRatio || 1);
			const W = Math.round(w * dpr);
			const H = Math.round(h * dpr);
			if (el.width !== W || el.height !== H) {
				el.width = W;
				el.height = H;
			}
			const ctx = el.getContext('2d');
			if (!ctx) return;
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.clearRect(0, 0, W, H);
			small ??= document.createElement('canvas');
			shadow(ctx, small, w, h, dpr, b, geo.v, geo.ox, geo.oy);
			draw(ctx, dpr, b, geo.v, geo.ox, geo.oy, col);
		});
		return () => cancelAnimationFrame(id);
	});

	// Поворот: пока палец на модели, угол идёт за ним один к одному
	let grab: { id: number; x: number; yaw: number } | null = null;
	let turning = $state(false);
	function down(e: PointerEvent) {
		if (e.button !== 0) return;
		grab = { id: e.pointerId, x: e.clientX, yaw: yaw.current };
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		turning = true;
	}
	function move(e: PointerEvent) {
		if (!grab || e.pointerId !== grab.id) return;
		const raw = grab.yaw + ((e.clientX - grab.x) / Math.max(200, cw)) * 2.4;
		// за крайним углом модель идёт туже, а не упирается
		const over = Math.abs(raw) - LIMIT;
		yaw.set(over > 0 ? Math.sign(raw) * (LIMIT + over * 0.2) : raw, { duration: 0 });
	}
	function up() {
		if (!grab) return;
		grab = null;
		turning = false;
		if (Math.abs(yaw.current) > LIMIT) yaw.set(Math.sign(yaw.current) * LIMIT, { duration: 220 });
	}
	function flip() {
		yaw.set(yaw.current < 0 ? -HOME : HOME, { duration: prefersReducedMotion.current ? 0 : 420 });
	}

	const label = $derived(
		`Модель: ${rule.label.toLowerCase()}, ${rule.dims.map((d) => `${d.label.toLowerCase()} ${spec[d.key]} мм`).join(', ')}`
	);
</script>

{#if mini}
	<span class="mini" bind:clientWidth={cw} bind:clientHeight={ch} aria-hidden="true"><canvas bind:this={canvas}></canvas></span>
{:else}
	<div class="box">
		<div class="stage">
			<!-- Мышью и пальцем модель поворачивается перетаскиванием, с клавиатуры — кнопкой ниже -->
			<div
				class={['hit', { turning }]}
				role="img"
				aria-label={label}
				bind:clientWidth={cw}
				bind:clientHeight={ch}
				onpointerdown={down}
				onpointermove={move}
				onpointerup={up}
				onpointercancel={up}
			>
				<canvas bind:this={canvas}></canvas>
				<svg viewBox="0 0 {cw || 1} {ch || 1}" aria-hidden="true">
					{#each dims as d (d.key)}
						<g class={['dim', { on: active === d.key }]}>
							<line class="ext" x1={d.ea[0]} y1={d.ea[1]} x2={d.a[0]} y2={d.a[1]} />
							<line class="ext" x1={d.eb[0]} y1={d.eb[1]} x2={d.b[0]} y2={d.b[1]} />
							<line x1={d.a[0]} y1={d.a[1]} x2={d.b[0]} y2={d.b[1]} />
							<circle cx={d.a[0]} cy={d.a[1]} r="3" />
							<circle cx={d.b[0]} cy={d.b[1]} r="3" />
							<text x={(d.a[0] + d.b[0]) / 2 + d.dx} y={(d.a[1] + d.b[1]) / 2 + d.dy} text-anchor={d.anchor}>{spec[d.key]}</text>
						</g>
					{/each}
				</svg>
			</div>
			<button class="turn" type="button" onclick={flip}>
				<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" /><path d="M21 3v5h-5" />
				</svg>
				<span>Повернуть</span>
			</button>
		</div>
	</div>
{/if}

<style>
	.mini,
	.mini canvas {
		display: block;
		width: 100%;
		height: 100%;
	}
	.box {
		container-type: inline-size;
	}
	.stage {
		position: relative;
		height: var(--model-h, clamp(250px, min(64cqi, 44vh), 440px));
		overflow: hidden;
		/* бетонные стена и пол мастерской */
		background:
			linear-gradient(rgb(226 223 217 / 0.72) 0 46%, rgb(188 184 176 / 0.62) 76%),
			var(--color-bg) url('../assets/tex/concrete.webp') center 30% / 900px auto;
		color: var(--color-text);
	}
	.hit {
		position: absolute;
		inset: 0;
		cursor: grab;
		touch-action: pan-y;
		-webkit-user-select: none;
		user-select: none;
	}
	.hit.turning {
		cursor: grabbing;
	}
	.hit canvas,
	.hit svg {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
	.dim line {
		stroke: var(--color-text);
		stroke-width: 1.25;
	}
	.dim .ext {
		stroke-width: 0.75;
		opacity: 0.45;
	}
	.dim circle {
		fill: var(--color-text);
	}
	.dim text {
		font-family: var(--font-display);
		font-weight: 800;
		font-size: 19px;
		font-variant-numeric: tabular-nums;
		fill: var(--color-text);
		paint-order: stroke;
		stroke: #d9d6d0;
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	/* Размер, который сейчас меняют */
	.dim.on line:not(.ext) {
		stroke-width: 4;
	}
	.dim.on circle {
		r: 5px;
	}
	.dim.on text {
		font-size: 25px;
	}
	.turn {
		position: absolute;
		right: 8px;
		top: 8px;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 12px;
		color: var(--color-text);
		font-weight: 600;
		font-size: 0.94rem;
		cursor: pointer;
	}
	.turn:focus-visible {
		outline-color: var(--color-text);
		outline-offset: -3px;
	}
	@media (hover: hover) {
		.turn:hover span {
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}
	@media (max-width: 959.98px) {
		.turn span {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
	}
</style>
