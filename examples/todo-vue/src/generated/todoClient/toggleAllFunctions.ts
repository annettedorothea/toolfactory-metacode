import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { ToggleAllBag, ToggleAllOutcome } from './todoClientTypes.js';

export interface ToggleAllFunctions {
    resolve(bag: ToggleAllBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<ToggleAllOutcome>
}
