import type { OrdersLookups } from './ordersLookups.js';
import type { ProcessOrderLineBag, ProcessOrderLineOutcome } from './ordersTypes.js';

export interface ProcessOrderLineFunctions {
    resolveOutcome(bag: ProcessOrderLineBag, lookups: OrdersLookups): Promise<ProcessOrderLineOutcome>
}
