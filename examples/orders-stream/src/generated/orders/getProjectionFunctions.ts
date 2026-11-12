import type { OrdersLookups } from './ordersLookups.js';
import type { GetProjectionBag } from './ordersTypes.js';

export interface GetProjectionFunctions {
    setTotals(bag: GetProjectionBag, lookups: OrdersLookups): Promise<void>
}
