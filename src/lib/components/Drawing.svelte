<script lang="ts">
	/*
	  Чертёж изделия: вид спереди и вид сбоку в одном масштабе, с размерными линиями.
	  Перестраивается по Spec. 1 единица viewBox = 1 px, поэтому подписи не мельчают на телефоне.
	*/
	import { PRICING, type Spec } from '#lib/pricing.js';
	import { frameColors } from '#lib/site.js';

	let { spec }: { spec: Spec } = $props();

	type Kind = 'wood' | 'steel' | 'soft';
	interface Part {
		x: number;
		y: number; // от пола вверх, мм
		w: number;
		h: number;
		kind: Kind;
	}

	// Размер листа задаёт CSS (см. .sheet), здесь только читаем его
	let cw = $state(640);
	let ch = $state(397);

	const steel = $derived(frameColors.find((c) => c.id === spec.frameColor)?.hex ?? '#111111');
	const wood = $derived(PRICING.wood[spec.wood].tone);
	const fill = (k: Kind) => (k === 'wood' ? wood : k === 'steel' ? steel : '#c9a84c');

	function build(s: Spec): { front: Part[]; side: Part[]; fw: number; sw: number } {
		const p = PRICING.profile[s.profile].mm;
		const t = s.thickness;
		const { length: L, depth: D, height: H } = s;
		const front: Part[] = [];
		const side: Part[] = [];
		const st = (a: Part[], x: number, y: number, w: number, h: number) =>
			a.push({ x, y, w, h, kind: 'steel' });
		const wd = (a: Part[], x: number, y: number, w: number, h: number) =>
			a.push({ x, y, w, h, kind: 'wood' });

		if (s.product === 'table' || s.product === 'bar') {
			const inset = Math.min(140, L * 0.08);
			const insetD = Math.min(70, D * 0.12);
			st(front, inset, 0, p, H - t);
			st(front, L - inset - p, 0, p, H - t);
			if (s.product === 'bar' && L > 2400) st(front, L / 2 - p / 2, 0, p, H - t);
			st(front, inset, H - t - p, L - 2 * inset, p);
			st(side, insetD, 0, p, H - t);
			st(side, D - insetD - p, 0, p, H - t);
			st(side, insetD, H - t - p, D - 2 * insetD, p);
			if (s.product === 'bar') {
				st(front, inset, 230, L - 2 * inset, p);
				st(side, insetD, 230, D - 2 * insetD, p);
			} else {
				st(side, insetD, 0, D - 2 * insetD, p);
			}
			wd(front, 0, H - t, L, t);
			wd(side, 0, H - t, D, t);
			return { front, side, fw: L, sw: D };
		}

		if (s.product === 'shelf') {
			const n = Math.max(2, s.shelves);
			for (let i = 0; i < n; i++) {
				const y = 80 + (i * (H - 80 - t)) / (n - 1);
				wd(front, p, y, L - 2 * p, t);
				wd(side, p, y, D - 2 * p, t);
			}
			st(front, 0, 0, p, H);
			st(front, L - p, 0, p, H);
			if (L > 1600) st(front, L / 2 - p / 2, 0, p, H);
			st(side, 0, 0, p, H);
			st(side, D - p, 0, p, H);
			return { front, side, fw: L, sw: D };
		}

		if (s.product === 'stool') {
			const S = PRICING.stool.seat;
			const seatT = s.softSeat ? 60 : t;
			for (const a of [front, side]) {
				st(a, 20, 0, p, H - seatT);
				st(a, S - 20 - p, 0, p, H - seatT);
				st(a, 20, 220, S - 40, p);
				st(a, 20, H - seatT - p, S - 40, p);
				a.push({ x: 0, y: H - seatT, w: S, h: seatT, kind: s.softSeat ? 'soft' : 'wood' });
			}
			if (s.back) {
				st(front, 20, H, p, 300);
				st(front, S - 20 - p, H, p, 300);
				wd(front, 20, H + 150, S - 40, 150);
				st(side, S - 20 - p, H, p, 300);
				wd(side, S - 20 - p - 22, H + 150, 22, 150);
			}
			return { front, side, fw: S, sw: S };
		}

		// ресепшн
		st(front, 0, 0, p, H - t);
		st(front, L - p, 0, p, H - t);
		st(front, 0, 0, L, p);
		const slatW = 70;
		const gap = 30;
		const count = Math.max(1, Math.floor((L - 2 * p - gap) / (slatW + gap)));
		const used = count * slatW + (count - 1) * gap;
		const start = p + (L - 2 * p - used) / 2;
		for (let i = 0; i < count; i++) wd(front, start + i * (slatW + gap), p + 20, slatW, H - t - p - 40);
		wd(front, 0, H - t, L, t);
		st(side, 0, 0, p, H - t);
		st(side, D - p, 0, p, H - t);
		st(side, 0, 0, D, p);
		wd(side, 0, p + 20, 24, H - t - p - 40);
		wd(side, 0, H - t, D, t);
		return { front, side, fw: L, sw: D };
	}

	const g = $derived.by(() => {
		const b = build(spec);
		const topMm = Math.max(...[...b.front, ...b.side].map((r) => r.y + r.h));
		const padL = 18;
		const padR = 58; // место под размер высоты
		const padT = 46; // место под размеры ширины
		const padB = 40; // пол и подписи видов
		const gap = cw < 480 ? 34 : 56;
		const availW = cw - padL - padR - gap;
		const availH = ch - padT - padB;
		const k = Math.min(availW / (b.fw + b.sw), availH / topMm);
		const total = (b.fw + b.sw) * k + gap;
		const x0 = padL + (cw - padL - padR - total) / 2;
		const floor = ch - padB;
		const fx = x0;
		const sx = x0 + b.fw * k + gap;
		const map = (parts: Part[], ox: number) =>
			parts.map((r) => ({
				x: ox + r.x * k,
				y: floor - (r.y + r.h) * k,
				w: Math.max(1.5, r.w * k),
				h: Math.max(1.5, r.h * k),
				kind: r.kind
			}));
		return {
			front: map(b.front, fx),
			side: map(b.side, sx),
			fx,
			sx,
			fw: b.fw * k,
			sw: b.sw * k,
			floor,
			top: floor - topMm * k,
			hTop: floor - spec.height * k,
			fwMm: b.fw,
			swMm: b.sw
		};
	});

	const label = $derived(
		`Чертёж: вид спереди ${g.fwMm} на ${spec.height} мм, вид сбоку ${g.swMm} на ${spec.height} мм`
	);
</script>

<div class="box">
<div class="sheet" bind:clientWidth={cw} bind:clientHeight={ch}>
	<svg viewBox="0 0 {cw} {ch}" role="img" aria-label={label}>
		<!-- пол -->
		<line class="floor" x1={g.fx - 14} x2={g.fx + g.fw + 14} y1={g.floor + 0.75} y2={g.floor + 0.75} />
		<line class="floor" x1={g.sx - 14} x2={g.sx + g.sw + 14} y1={g.floor + 0.75} y2={g.floor + 0.75} />

		{#each [...g.front, ...g.side] as r, i (i)}
			<rect class="part" x={r.x} y={r.y} width={r.w} height={r.h} fill={fill(r.kind)} />
		{/each}

		<!-- размер: ширина вида спереди -->
		{@render hdim(g.fx, g.fx + g.fw, g.top, g.fwMm)}
		<!-- размер: ширина вида сбоку -->
		{@render hdim(g.sx, g.sx + g.sw, g.top, g.swMm)}
		<!-- размер: высота -->
		<g class="dim">
			<line x1={g.sx + g.sw + 4} x2={g.sx + g.sw + 34} y1={g.hTop} y2={g.hTop} />
			<line x1={g.sx + g.sw + 4} x2={g.sx + g.sw + 34} y1={g.floor} y2={g.floor} />
			<line x1={g.sx + g.sw + 26} x2={g.sx + g.sw + 26} y1={g.hTop} y2={g.floor} />
			<line class="tick" x1={g.sx + g.sw + 22} x2={g.sx + g.sw + 30} y1={g.hTop + 4} y2={g.hTop - 4} />
			<line class="tick" x1={g.sx + g.sw + 22} x2={g.sx + g.sw + 30} y1={g.floor + 4} y2={g.floor - 4} />
			<text
				x={g.sx + g.sw + 44}
				y={(g.hTop + g.floor) / 2}
				text-anchor="middle"
				transform="rotate(-90 {g.sx + g.sw + 44} {(g.hTop + g.floor) / 2})">{spec.height}</text
			>
		</g>

		<text class="view" x={g.fx + g.fw / 2} y={g.floor + 26} text-anchor="middle">спереди</text>
		<text class="view" x={g.sx + g.sw / 2} y={g.floor + 26} text-anchor="middle">сбоку</text>
	</svg>
</div>
</div>

{#snippet hdim(x1: number, x2: number, top: number, value: number)}
	<g class="dim">
		<line {x1} x2={x1} y1={top - 4} y2={top - 30} />
		<line x1={x2} {x2} y1={top - 4} y2={top - 30} />
		<line {x1} {x2} y1={top - 22} y2={top - 22} />
		<line class="tick" x1={x1 - 4} x2={x1 + 4} y1={top - 18} y2={top - 26} />
		<line class="tick" x1={x2 - 4} x2={x2 + 4} y1={top - 18} y2={top - 26} />
		<text x={(x1 + x2) / 2} y={top - 29} text-anchor="middle">{value}</text>
	</g>
{/snippet}

<style>
	.box {
		container-type: inline-size;
	}
	.sheet {
		/* от ширины колонки, но не выше 45% окна: липкая панель помещается и на невысоком ноутбуке */
		height: clamp(300px, min(62cqi, 45vh), 420px);
		background: var(--color-surface);
		color: #000;
		border-start-start-radius: var(--cut);
		overflow: hidden;
	}
	@media (min-width: 960px) {
		.sheet {
			height: clamp(230px, min(62cqi, 38vh), 420px);
		}
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	.part {
		stroke: #000;
		stroke-width: 1;
		shape-rendering: crispEdges;
	}
	.floor {
		stroke: #000;
		stroke-width: 1.5;
	}
	.dim line {
		stroke: #000;
		stroke-width: 1;
	}
	.dim .tick {
		stroke-width: 1.5;
	}
	.dim text {
		font-family: var(--font-sans);
		font-size: 14px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		fill: #000;
	}
	.view {
		font-family: var(--font-sans);
		font-size: 13px;
		fill: var(--color-text-muted);
	}
</style>
