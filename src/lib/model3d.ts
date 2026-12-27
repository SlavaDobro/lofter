/*
  Объёмная модель изделия для калькулятора, без сторонних библиотек.
  Изделие собирается из брусков (box), у всех стороны параллельны осям. Проекция параллельная,
  поэтому каждая грань — параллелограмм и фактура дерева ложится на неё точно, через setTransform.

  Оси, мм: x — длина, y — вверх от пола, z — от зрителя вглубь (0 — лицевая сторона).
*/
import { PRICING, type Spec } from './pricing.js';

export type Kind = 'wood' | 'steel' | 'soft';
export interface Box {
	x: number;
	y: number;
	z: number;
	w: number;
	h: number;
	d: number;
	kind: Kind;
	/** верх стола: на нём видны живой край или река из смолы */
	slab?: boolean;
}
export type Size = Pick<Spec, 'length' | 'depth' | 'height'>;
export type Pt = [number, number];

export function build(s: Spec, size: Size): Box[] {
	const p = PRICING.profile[s.profile].mm;
	const t = s.thickness;
	const { length: L, depth: D, height: H } = size;
	const out: Box[] = [];
	const add = (kind: Kind, x: number, y: number, z: number, w: number, h: number, d: number, slab = false) =>
		out.push({ kind, x, y, z, w, h, d, slab });

	switch (s.product) {
		case 'table':
		case 'bar': {
			const bar = s.product === 'bar';
			const ix = Math.min(140, L * 0.08);
			const iz = Math.min(70, D * 0.12);
			const x2 = L - ix - p;
			const z2 = D - iz - p;
			const posts = bar && L > 2400 ? [ix, L / 2 - p / 2, x2] : [ix, x2];
			const low = bar ? 230 : 0;
			for (const x of posts) {
				// замкнутая рама-опора: внизу перекладина у стола, у стойки — подножка
				if (!bar) add('steel', x, 0, iz, p, p, D - 2 * iz);
				for (const z of [iz, z2]) add('steel', x, bar ? 0 : p, z, p, H - t - 2 * p + (bar ? p : 0), p);
				if (bar) add('steel', x, low, iz + p, p, p, z2 - iz - p);
				add('steel', x, H - t - p, iz, p, p, D - 2 * iz);
			}
			for (let i = 1; i < posts.length; i++) {
				const a = posts[i - 1] + p;
				const w = posts[i] - a;
				for (const z of [iz, z2]) add('steel', a, H - t - p, z, w, p, p);
				if (bar) add('steel', a, low, iz, w, p, p);
			}
			add('wood', 0, H - t, 0, L, t, D, true);
			break;
		}
		case 'shelf': {
			const n = Math.max(2, s.shelves);
			const posts = L > 1600 ? [0, L / 2 - p / 2, L - p] : [0, L - p];
			const ys = Array.from({ length: n }, (_, i) => 80 + (i * (H - 80 - t)) / (n - 1));
			for (const x of posts) {
				for (const z of [0, D - p]) add('steel', x, 0, z, p, H, p);
				for (const y of ys) add('steel', x, y, p, p, t, D - 2 * p);
			}
			for (let i = 1; i < posts.length; i++) {
				const a = posts[i - 1] + p;
				for (const y of ys) add('wood', a, y, 0, posts[i] - a, t, D);
			}
			break;
		}
		case 'stool': {
			const S = PRICING.stool.seat;
			const seat = s.softSeat ? 60 : t;
			const a = 20;
			const b = S - 20 - p;
			const top = H - seat;
			for (const x of [a, b]) for (const z of [a, b]) add('steel', x, 0, z, p, top - p, p);
			for (const y of [220, top - p]) {
				const corner = y === 220 ? p : 0;
				for (const z of [a, b]) add('steel', a + corner, y, z, b + p - a - 2 * corner, p, p);
				for (const x of [a, b]) add('steel', x, y, a + p, p, p, b - a - p);
			}
			add(s.softSeat ? 'soft' : 'wood', 0, top, 0, S, seat, S);
			if (s.back) {
				for (const x of [a, b]) add('steel', x, H, S - p, p, 300, p);
				add('wood', a, H + 150, S - p - 22, b + p - a, 150, 22);
			}
			break;
		}
		case 'reception': {
			const body = H - t;
			for (const x of [0, L - p]) for (const z of [30, D - p]) add('steel', x, 0, z, p, body, p);
			for (const x of [0, L - p]) add('steel', x, 0, 30 + p, p, p, D - 30 - 2 * p);
			for (const x of [0, L - p]) add('steel', x, body - p, 30 + p, p, p, D - 30 - 2 * p);
			add('steel', p, 0, 30, L - 2 * p, body, 12);
			const step = 100;
			const count = Math.max(1, Math.round((L + 30) / step));
			const pitch = (L + 30) / count;
			for (let i = 0; i < count; i++) add('wood', i * pitch, 60, 0, pitch - 30, body - 90, 30);
			add('wood', 0, body, 0, L, t, D, true);
			break;
		}
	}
	return out;
}

/** Параллельная проекция: поворот вокруг вертикали и взгляд немного сверху */
export interface View {
	/** экранные px на 1 мм по каждой оси */
	ax: Pt;
	ay: Pt;
	az: Pt;
	/** рост глубины вдоль осей: знак говорит, какая сторона дальше */
	g: [number, number, number];
}

export function view(yaw: number, pitch: number, k: number): View {
	const c = Math.cos(yaw);
	const s = Math.sin(yaw);
	const cp = Math.cos(pitch);
	const sp = Math.sin(pitch);
	return {
		ax: [c * k, -s * sp * k],
		ay: [0, -cp * k],
		az: [-s * k, -c * sp * k],
		g: [s * cp, -sp, c * cp]
	};
}

export const at = (v: View, x: number, y: number, z: number): Pt => [
	x * v.ax[0] + z * v.az[0],
	x * v.ax[1] + y * v.ay[1] + z * v.az[1]
];

export function extents(pts: Pt[]) {
	const xs = pts.map((p) => p[0]);
	const ys = pts.map((p) => p[1]);
	return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

/** Порядок рисования: от дальних брусков к ближним. Бруски не пересекаются, поэтому хватает сравнения по осям */
export function order(boxes: Box[], v: View): Box[] {
	const e = 0.01;
	const axes: ['x' | 'y' | 'z', 'w' | 'h' | 'd', number][] = [
		['x', 'w', v.g[0]],
		['y', 'h', v.g[1]],
		['z', 'd', v.g[2]]
	];
	/** a точно не закрывает b */
	const cannotHide = (a: Box, b: Box) =>
		axes.some(([o, l, g]) => (g > 0 ? b[o] + b[l] <= a[o] + e : a[o] + a[l] <= b[o] + e));
	const n = boxes.length;
	const done = new Uint8Array(n);
	const out: Box[] = [];
	const visit = (i: number) => {
		if (done[i]) return;
		done[i] = 1;
		// сначала всё, что лежит за бруском i
		for (let j = 0; j < n; j++) {
			if (!done[j] && cannotHide(boxes[j], boxes[i]) && !cannotHide(boxes[i], boxes[j])) visit(j);
		}
		out.push(boxes[i]);
	};
	for (let i = 0; i < n; i++) visit(i);
	return out;
}

/** Осветлить (f > 0) или затемнить (f < 0) цвет #rrggbb */
export function shade(hex: string, f: number): string {
	const n = Number.parseInt(hex.slice(1), 16);
	const mix = (c: number) => Math.round(f > 0 ? c + (255 - c) * f : c * (1 + f));
	return `rgb(${mix(n >> 16)} ${mix((n >> 8) & 255)} ${mix(n & 255)})`;
}

export interface Paint {
	steel: string;
	wood: string;
	soft: string;
	texture?: CanvasImageSource & { width: number };
	finish: 'slab' | 'resin' | 'plain';
}

/** Нарисовать изделие. ox, oy — экранная точка начала координат */
export function draw(ctx: CanvasRenderingContext2D, dpr: number, boxes: Box[], v: View, ox: number, oy: number, paint: Paint) {
	const pattern = paint.texture ? ctx.createPattern(paint.texture, 'repeat') : null;
	const mmPerPx = paint.texture ? 3000 / paint.texture.width : 1;
	const left = v.g[0] > 0;

	/** грань: начало, оси u и v в мм */
	const face = (o: Pt, U: Pt, V: Pt, lu: number, lv: number, fill: () => void) => {
		ctx.setTransform(U[0] * dpr, U[1] * dpr, V[0] * dpr, V[1] * dpr, (ox + o[0]) * dpr, (oy + o[1]) * dpr);
		ctx.beginPath();
		ctx.rect(0, 0, lu, lv);
		fill();
	};
	const outline = (pts: Pt[], color: string) => {
		ctx.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
		ctx.beginPath();
		pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
		ctx.closePath();
		ctx.strokeStyle = color;
		ctx.lineWidth = 0.75;
		ctx.lineJoin = 'round';
		ctx.stroke();
	};

	order(boxes, v).forEach((b) => {
		const { x, y, z, w, h, d } = b;
		const grain = w >= h && w >= d ? 'x' : h >= d ? 'y' : 'z';
		const seed = (x * 1.7 + y * 2.3 + z * 0.9) % 900;
		const sx = left ? x : x + w;
		const faces: { o: Pt; U: Pt; V: Pt; lu: number; lv: number; dark: number; end: boolean; flip: boolean; top?: boolean }[] = [
			{ o: at(v, sx, y, z), U: v.az, V: v.ay, lu: d, lv: h, dark: 0.36, end: grain === 'x', flip: grain === 'y' },
			{ o: at(v, x, y, z), U: v.ax, V: v.ay, lu: w, lv: h, dark: 0.16, end: grain === 'z', flip: grain === 'y' },
			{ o: at(v, x, y + h, z), U: v.ax, V: v.az, lu: w, lv: d, dark: 0, end: grain === 'y', flip: grain === 'z', top: true }
		];
		for (const f of faces) {
			face(f.o, f.U, f.V, f.lu, f.lv, () => {
				if (b.kind === 'steel') {
					ctx.fillStyle = shade(paint.steel, f.top ? 0.2 : f.dark > 0.2 ? -0.3 : 0.05);
					ctx.fill();
					return;
				}
				const base = b.kind === 'soft' ? paint.soft : paint.wood;
				ctx.fillStyle = base;
				ctx.fill();
				if (b.kind === 'wood' && pattern && !f.end) {
					const m = new DOMMatrix();
					if (f.flip) m.rotateSelf(90);
					m.translateSelf(-seed, -seed * 0.37).scaleSelf(mmPerPx, mmPerPx);
					pattern.setTransform(m);
					ctx.fillStyle = pattern;
					ctx.fill();
				}
				if (f.dark || f.end) {
					ctx.fillStyle = `rgb(20 10 4 / ${f.dark + (f.end ? 0.12 : 0)})`;
					ctx.fill();
				}
				if (f.top && b.slab && paint.finish !== 'plain') slabTop(ctx, f.lu, f.lv, paint.finish);
			});
			const c = (u: number, q: number): Pt => [f.o[0] + f.U[0] * u + f.V[0] * q, f.o[1] + f.U[1] * u + f.V[1] * q];
			outline([c(0, 0), c(f.lu, 0), c(f.lu, f.lv), c(0, f.lv)], b.kind === 'steel' ? 'rgb(0 0 0 / 0.55)' : 'rgb(30 14 4 / 0.42)');
		}
	});
	ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** Живой край или река из смолы на верхней грани */
function slabTop(ctx: CanvasRenderingContext2D, lu: number, lv: number, finish: 'slab' | 'resin') {
	const wave = (u: number, k: number) => Math.sin(u / 190 + k) * 0.5 + Math.sin(u / 73 + k * 2.1) * 0.3 + Math.sin(u / 410 + k) * 0.6;
	const band = (from: (u: number) => number, to: (u: number) => number, color: string) => {
		ctx.beginPath();
		for (let u = 0; u <= lu; u += 20) ctx.lineTo(u, from(u));
		ctx.lineTo(lu, from(lu));
		ctx.lineTo(lu, to(lu));
		for (let u = lu; u >= 0; u -= 20) ctx.lineTo(u, to(u));
		ctx.lineTo(0, to(0));
		ctx.closePath();
		ctx.fillStyle = color;
		ctx.fill();
	};
	if (finish === 'slab') {
		band(() => 0, (u) => 24 + wave(u, 0) * 13, '#3b2415');
		band(() => lv, (u) => lv - 24 - wave(u, 2) * 13, '#3b2415');
	} else {
		const half = lv * 0.11;
		band((u) => lv / 2 - half + wave(u, 1) * lv * 0.06, (u) => lv / 2 + half + wave(u, 4) * lv * 0.06, '#26393f');
		band((u) => lv / 2 - half * 0.2 + wave(u, 1) * lv * 0.05, (u) => lv / 2 + half * 0.1 + wave(u, 1.4) * lv * 0.05, 'rgb(150 185 190 / 0.28)');
	}
}

/** Тень на полу: рисуется в маленький холст и растягивается, получается мягкий край */
export function shadow(target: CanvasRenderingContext2D, small: HTMLCanvasElement, w: number, h: number, dpr: number, boxes: Box[], v: View, ox: number, oy: number) {
	const q = 0.16;
	small.width = Math.max(1, Math.ceil(w * q));
	small.height = Math.max(1, Math.ceil(h * q));
	const c = small.getContext('2d');
	if (!c) return;
	c.setTransform(q, 0, 0, q, ox * q, oy * q);
	const drop = (x: number, y: number, z: number) => at(v, x + y * 0.16, 0, z + y * 0.14);
	for (const b of boxes) {
		const pts: Pt[] = [];
		for (const x of [b.x, b.x + b.w]) for (const y of [b.y, b.y + b.h]) for (const z of [b.z, b.z + b.d]) pts.push(drop(x, y, z));
		const hull = convex(pts);
		c.beginPath();
		hull.forEach((p) => c.lineTo(p[0], p[1]));
		c.closePath();
		c.fill();
	}
	target.setTransform(dpr, 0, 0, dpr, 0, 0);
	target.globalAlpha = 0.34;
	target.imageSmoothingQuality = 'high';
	target.drawImage(small, 0, 0, small.width / q, small.height / q);
	target.globalAlpha = 1;
}

function convex(pts: Pt[]): Pt[] {
	const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const half = (list: Pt[]) => {
		const r: Pt[] = [];
		for (const p of list) {
			while (r.length > 1 && cross(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop();
			r.push(p);
		}
		r.pop();
		return r;
	};
	return [...half(s), ...half(s.reverse())];
}
