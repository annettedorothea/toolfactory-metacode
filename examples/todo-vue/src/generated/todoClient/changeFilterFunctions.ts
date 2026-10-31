import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { ChangeFilterBag, ChangeFilterOutcome } from './todoClientTypes.js';

export interface ChangeFilterFunctions {
    resolve(bag: ChangeFilterBag, lookups: TodoClientLookups, gateways: TodoClientGateways): Promise<ChangeFilterOutcome>
}
