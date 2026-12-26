import type { ProductId } from './pricing.js';

/** Плитка изделия передаёт выбранный тип калькулятору */
export const pick = $state<{ product: ProductId | null }>({ product: null });
