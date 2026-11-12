import type { CategoryTotal } from './ordersTypes.js';

export interface OrdersLookups {
    categoryTotal(categoryId: string): Promise<CategoryTotal>
    allTotals(): Promise<CategoryTotal[]>
}
