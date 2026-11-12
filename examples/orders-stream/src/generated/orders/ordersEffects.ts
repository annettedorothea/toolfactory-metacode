import type { CategoryTotal } from './ordersTypes.js';

export interface OrdersEffects {
    applyPurchase(args: { orderId: string; categoryId: string; amount: number }): Promise<CategoryTotal>
    applyRefund(args: { orderId: string; categoryId: string; amount: number }): Promise<CategoryTotal>
    applyCancel(args: { orderId: string; categoryId: string }): Promise<CategoryTotal>
    recordAlert(args: { kind: string; orderId: string }): Promise<void>
}
