/*
  Расчёт стоимости по формуле.

  ВНИМАНИЕ: все расценки ниже ВРЕМЕННЫЕ, подобраны по рынку «на глаз», чтобы показать работу калькулятора.
  Перед публикацией заменить на прайс заказчика: правится только объект PRICING, формулы трогать не нужно.

  Функция estimate() принимает описание изделия (Spec) и возвращает цену с разбивкой.
  Если позже подключим ИИ, он будет только превращать слова посетителя в Spec — цену по-прежнему считает эта формула.
*/
import type { FrameColorId } from './site.js';

export type ProductId = 'table' | 'bar' | 'shelf' | 'stool' | 'reception';
export type WoodId = 'pine' | 'ash' | 'oak' | 'slab' | 'resin';
export type ProfileId = 'p20' | 'p40' | 'p60';
export type FinishId = 'oil' | 'lacquer' | 'stain';
export type Thickness = 30 | 40 | 60;
export type DimKey = 'length' | 'depth' | 'height';

export interface Spec {
	product: ProductId;
	/** мм */
	length: number;
	depth: number;
	height: number;
	shelves: number;
	wood: WoodId;
	thickness: Thickness;
	profile: ProfileId;
	frameColor: FrameColorId;
	finish: FinishId;
	/** только для стула */
	softSeat: boolean;
	back: boolean;
	qty: number;
}

export const PRICING = {
	note: 'Временные расценки от 26.12.2026. Заменить на прайс заказчика.',
	/** ₽ за м² щита толщиной 40 мм, с раскроем и шлифовкой */
	wood: {
		pine: { label: 'Сосна', perM2: 9_000, tone: '#dcc08f' },
		ash: { label: 'Ясень', perM2: 19_000, tone: '#d6c19c' },
		oak: { label: 'Дуб', perM2: 24_000, tone: '#b98b56' },
		slab: { label: 'Слэб с живым краем', perM2: 38_000, tone: '#8c5c35' },
		resin: { label: 'Слэб со смолой', perM2: 62_000, tone: '#6a4428' }
	} satisfies Record<WoodId, { label: string; perM2: number; tone: string }>,
	/** множитель к цене дерева за толщину */
	thickness: { 30: 0.85, 40: 1, 60: 1.35 } satisfies Record<Thickness, number>,
	/** ₽ за погонный метр каркаса: труба, резка, сварка, зачистка, порошковая окраска */
	profile: {
		p20: { label: '20×20 мм', hint: 'лёгкий', perM: 850, mm: 20 },
		p40: { label: '40×40 мм', hint: 'стандартный', perM: 1_350, mm: 40 },
		p60: { label: '60×60 мм', hint: 'массивный', perM: 2_100, mm: 60 }
	} satisfies Record<ProfileId, { label: string; hint: string; perM: number; mm: number }>,
	/** множитель к цене дерева за покрытие */
	finish: {
		oil: { label: 'Масло с твёрдым воском', k: 1 },
		lacquer: { label: 'Матовый лак', k: 1.06 },
		stain: { label: 'Тонировка и масло', k: 1.1 }
	} satisfies Record<FinishId, { label: string; k: number }>,
	/** ₽ за сборку, подгонку и упаковку одного изделия */
	labour: { table: 9_000, bar: 14_000, shelf: 8_000, stool: 3_500, reception: 24_000 } satisfies Record<
		ProductId,
		number
	>,
	stool: { seat: 340, softSeat: 1_800, back: 1_900 },
	/** обшивка фасада ресепшн рейками: доля от цены щита */
	claddingShare: 0.5,
	/** скидка за количество одинаковых изделий */
	qtyDiscount: [
		{ from: 10, k: 0.9 },
		{ from: 4, k: 0.95 }
	],
	/** вилка вокруг расчётной цены: цена предварительная */
	range: { low: 0.93, high: 1.1 },
	roundTo: 500
};

interface DimRule {
	key: DimKey;
	label: string;
	min: number;
	max: number;
	step: number;
	def: number;
}

export interface ProductRule {
	id: ProductId;
	label: string;
	/** как называется деревянная часть */
	woodPart: string;
	dims: DimRule[];
	shelves?: { min: number; max: number; def: number };
	/** готовые размеры: из расчёта 600 мм стола на человека */
	presets: { label: string; size: Partial<Pick<Spec, DimKey | 'shelves'>> }[];
	defaults: Partial<Spec>;
}

export const PRODUCTS: ProductRule[] = [
	{
		id: 'table',
		label: 'Стол',
		woodPart: 'Столешница',
		dims: [
			{ key: 'length', label: 'Длина', min: 800, max: 3000, step: 50, def: 1800 },
			{ key: 'depth', label: 'Ширина', min: 500, max: 1200, step: 50, def: 800 },
			{ key: 'height', label: 'Высота', min: 700, max: 800, step: 10, def: 750 }
		],
		presets: [
			{ label: 'На 4 человека', size: { length: 1200, depth: 800 } },
			{ label: 'На 6 человек', size: { length: 1800, depth: 800 } },
			{ label: 'На 8 человек', size: { length: 2400, depth: 900 } }
		],
		defaults: { wood: 'oak', thickness: 40, profile: 'p40' }
	},
	{
		id: 'bar',
		label: 'Барная стойка',
		woodPart: 'Столешница',
		dims: [
			{ key: 'length', label: 'Длина', min: 1000, max: 4000, step: 50, def: 2200 },
			{ key: 'depth', label: 'Глубина', min: 350, max: 700, step: 10, def: 450 },
			{ key: 'height', label: 'Высота', min: 1000, max: 1200, step: 10, def: 1100 }
		],
		presets: [
			{ label: 'На 2 места', size: { length: 1200 } },
			{ label: 'На 3 места', size: { length: 1800 } },
			{ label: 'На 4 места', size: { length: 2400 } }
		],
		defaults: { wood: 'oak', thickness: 40, profile: 'p40' }
	},
	{
		id: 'shelf',
		label: 'Стеллаж',
		woodPart: 'Полки',
		dims: [
			{ key: 'length', label: 'Ширина', min: 600, max: 2400, step: 50, def: 1200 },
			{ key: 'depth', label: 'Глубина', min: 250, max: 500, step: 10, def: 350 },
			{ key: 'height', label: 'Высота', min: 900, max: 2600, step: 50, def: 2000 }
		],
		shelves: { min: 2, max: 7, def: 5 },
		presets: [
			{ label: 'Низкий', size: { length: 1200, height: 900, shelves: 3 } },
			{ label: 'Узкий', size: { length: 800, height: 2000, shelves: 5 } },
			{ label: 'Широкий', size: { length: 1800, height: 2000, shelves: 5 } }
		],
		defaults: { wood: 'ash', thickness: 30, profile: 'p20' }
	},
	{
		id: 'stool',
		label: 'Барный стул',
		woodPart: 'Сиденье',
		dims: [{ key: 'height', label: 'Высота сиденья', min: 600, max: 800, step: 10, def: 750 }],
		presets: [
			{ label: 'К столешнице 900\u00A0мм', size: { height: 650 } },
			{ label: 'К стойке 1100\u00A0мм', size: { height: 800 } }
		],
		defaults: { wood: 'oak', thickness: 30, profile: 'p20', length: 340, depth: 340, qty: 4 }
	},
	{
		id: 'reception',
		label: 'Ресепшн',
		woodPart: 'Столешница и фасад',
		dims: [
			{ key: 'length', label: 'Длина', min: 1200, max: 4000, step: 50, def: 2000 },
			{ key: 'depth', label: 'Глубина', min: 500, max: 900, step: 10, def: 600 },
			{ key: 'height', label: 'Высота', min: 1000, max: 1200, step: 10, def: 1100 }
		],
		presets: [
			{ label: 'На 1 сотрудника', size: { length: 1400 } },
			{ label: 'На 2 сотрудников', size: { length: 2400 } }
		],
		defaults: { wood: 'oak', thickness: 40, profile: 'p40' }
	}
];

export const productRule = (id: ProductId): ProductRule => PRODUCTS.find((p) => p.id === id)!;

/** Изделие с размерами и материалами по умолчанию */
export function defaultSpec(product: ProductId, keep?: Partial<Spec>): Spec {
	const rule = productRule(product);
	const dim = (k: DimKey) => rule.dims.find((d) => d.key === k)?.def;
	return {
		product,
		length: dim('length') ?? 340,
		depth: dim('depth') ?? 340,
		height: dim('height') ?? 750,
		shelves: rule.shelves?.def ?? 0,
		wood: 'oak',
		thickness: 40,
		profile: 'p40',
		frameColor: keep?.frameColor ?? 'black',
		finish: keep?.finish ?? 'oil',
		softSeat: false,
		back: false,
		qty: 1,
		...rule.defaults
	};
}

export interface EstimateLine {
	label: string;
	detail: string;
	sum: number;
}

export interface Estimate {
	lines: EstimateLine[];
	/** за одно изделие */
	unit: number;
	discount: number;
	total: number;
	low: number;
	high: number;
	woodM2: number;
	frameM: number;
}

const round = (v: number, to = PRICING.roundTo) => Math.round(v / to) * to;
const m = (mm: number) => mm / 1000;

/** Площадь дерева (м²) и длина трубы (м) на одно изделие */
export function quantities(s: Spec): { woodM2: number; frameM: number; claddingM2: number } {
	const L = m(s.length);
	const D = m(s.depth);
	const H = m(s.height);
	switch (s.product) {
		case 'table':
			return { woodM2: L * D, frameM: 4 * H + 2 * (L + D) + L, claddingM2: 0 };
		case 'bar': {
			const legs = s.length > 2400 ? 6 : 4;
			return { woodM2: L * D, frameM: legs * H + 2 * (L + D) + L + 2 * D, claddingM2: 0 };
		}
		case 'shelf': {
			const posts = s.length > 1600 ? 6 : 4;
			return { woodM2: s.shelves * L * D, frameM: posts * H + s.shelves * 2 * (L + D), claddingM2: 0 };
		}
		case 'stool': {
			const seat = m(PRICING.stool.seat);
			return { woodM2: seat * seat, frameM: 4 * H + 8 * seat + (s.back ? 1.2 : 0), claddingM2: 0 };
		}
		case 'reception':
			return { woodM2: L * D, frameM: 6 * H + 4 * (L + D), claddingM2: L * H };
	}
}

const fmtQty = (v: number, unit: string) => `${v.toFixed(v < 10 ? 2 : 1).replace('.', ',')}\u00A0${unit}`;

export function estimate(s: Spec): Estimate {
	const q = quantities(s);
	const wood = PRICING.wood[s.wood];
	const profile = PRICING.profile[s.profile];
	const finish = PRICING.finish[s.finish];
	const rule = productRule(s.product);

	const woodRate = wood.perM2 * PRICING.thickness[s.thickness] * finish.k;
	const woodSum = q.woodM2 * woodRate + q.claddingM2 * woodRate * PRICING.claddingShare;
	const frameSum = q.frameM * profile.perM;
	let options = 0;
	const optionNames: string[] = [];
	if (s.product === 'stool') {
		if (s.softSeat) {
			options += PRICING.stool.softSeat;
			optionNames.push('мягкое сиденье');
		}
		if (s.back) {
			options += PRICING.stool.back;
			optionNames.push('спинка');
		}
	}
	const labour = PRICING.labour[s.product];

	const lines: EstimateLine[] = [
		{
			label: rule.woodPart,
			detail: `${wood.label.toLowerCase()}, ${s.thickness}\u00A0мм, ${fmtQty(q.woodM2 + q.claddingM2, 'м²')}`,
			sum: woodSum
		},
		{ label: 'Каркас', detail: `труба ${profile.label}, ${fmtQty(q.frameM, 'м')}`, sum: frameSum }
	];
	if (options) lines.push({ label: 'Опции', detail: optionNames.join(', '), sum: options });
	lines.push({ label: 'Сборка и упаковка', detail: 'за одно изделие', sum: labour });

	const unit = woodSum + frameSum + options + labour;
	const qty = Math.max(1, Math.round(s.qty));
	const k = PRICING.qtyDiscount.find((d) => qty >= d.from)?.k ?? 1;
	const total = unit * qty * k;

	return {
		lines,
		unit,
		discount: 1 - k,
		total,
		low: round(total * PRICING.range.low),
		high: round(total * PRICING.range.high),
		woodM2: q.woodM2 + q.claddingM2,
		frameM: q.frameM
	};
}

/** Самая низкая цена изделия: минимальные размеры, сосна, лёгкий каркас. Для подписи «от … ₽» */
export function priceFrom(product: ProductId): number {
	const rule = productRule(product);
	const s = defaultSpec(product);
	for (const d of rule.dims) s[d.key] = d.min;
	if (rule.shelves) s.shelves = rule.shelves.min;
	s.wood = 'pine';
	s.thickness = 30;
	s.profile = 'p20';
	s.qty = 1;
	return round(estimate(s).total * PRICING.range.low, 1000);
}

export const rub = (v: number) => `${Math.round(v).toLocaleString('ru-RU').replace(/\s/g, '\u00A0')}\u00A0₽`;

/** Короткое описание изделия одной строкой: для заявки и подписей */
export function describe(s: Spec): string {
	const rule = productRule(s.product);
	const size =
		s.product === 'stool'
			? `высота сиденья ${s.height}\u00A0мм`
			: `${s.length}\u00A0×\u00A0${s.depth}\u00A0×\u00A0${s.height}\u00A0мм`;
	const extra = [
		s.product === 'shelf' ? `полок: ${s.shelves}` : '',
		s.product === 'stool' && s.softSeat ? 'мягкое сиденье' : '',
		s.product === 'stool' && s.back ? 'со спинкой' : ''
	].filter(Boolean);
	return [
		`${rule.label}, ${size}`,
		`${PRICING.wood[s.wood].label.toLowerCase()} ${s.thickness}\u00A0мм`,
		`каркас ${PRICING.profile[s.profile].label}`,
		`покрытие: ${PRICING.finish[s.finish].label.toLowerCase()}`,
		...extra,
		`${s.qty}\u00A0шт`
	].join('; ');
}
