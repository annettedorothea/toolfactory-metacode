import type { TodoClientLookups } from './todoClientLookups.js';
import type { ChangeFilterBag, ChangeFilterOutcome } from './todoClientTypes.js';

export interface ChangeFilterFunctions {
    resolveOutcome(bag: ChangeFilterBag, lookups: TodoClientLookups): Promise<ChangeFilterOutcome>
}
