import type { TodoClientLookups } from './todoClientLookups.js';
import type { ToggleAllBag, ToggleAllOutcome } from './todoClientTypes.js';

export interface ToggleAllFunctions {
    resolveOutcome(bag: ToggleAllBag, lookups: TodoClientLookups): Promise<ToggleAllOutcome>
}
