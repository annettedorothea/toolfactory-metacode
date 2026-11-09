import type { TodoLookups } from './todoLookups.js';
import type { TodoGateways } from './todoGateways.js';
import type { ToggleAllBag, ToggleAllOutcome } from './todoTypes.js';

export interface ToggleAllFunctions {
    resolve(bag: ToggleAllBag, lookups: TodoLookups, gateways: TodoGateways): Promise<ToggleAllOutcome>
}
