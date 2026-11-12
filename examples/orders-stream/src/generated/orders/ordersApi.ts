import { processOrderLine, type ProcessOrderLineCallOptions } from './commands/processOrderLine.js';
import { notifyAlert, type NotifyAlertCallOptions } from './commands/notifyAlert.js';
import { getProjection, type GetProjectionCallOptions } from './queries/getProjection.js';
import type { OrdersDispatchDeps } from './dispatch.js';
import type { CategoryTotal } from './ordersTypes.js';

export type OrdersApi = {
    processOrderLine(params: { orderId: string; kind: string; categoryId: string; amount: number }, options?: ProcessOrderLineCallOptions): Promise<void>
    notifyAlert(params: { kind: string; orderId: string }, options?: NotifyAlertCallOptions): Promise<void>
    getProjection(params: Record<string, never>, options?: GetProjectionCallOptions): Promise<{ totals: CategoryTotal[] }>
};

export type OrdersModules = {
    orders: OrdersApi
};

export function createOrdersApi(deps: OrdersDispatchDeps): OrdersApi {
    return {
        processOrderLine: (params, options) => processOrderLine(params.orderId, params.kind, params.categoryId, params.amount, deps, options),
        notifyAlert: (params, options) => notifyAlert(params.kind, params.orderId, deps, options),
        getProjection: (_params, options) => getProjection(deps, options),
    };
}
