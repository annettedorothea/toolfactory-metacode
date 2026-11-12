import type { OrdersLookups } from './ordersLookups.js';
import type { NotifyAlertBag, NotifyAlertOutcome } from './ordersTypes.js';

export interface NotifyAlertFunctions {
    resolveOutcome(bag: NotifyAlertBag, lookups: OrdersLookups): Promise<NotifyAlertOutcome>
}
