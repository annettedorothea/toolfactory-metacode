import type { TodoLookups } from './todoLookups.js';
import type { ToggleAllBag, ToggleAllOutcome } from './todoTypes.js';

export interface ToggleAllFunctions {
    setDone(bag: ToggleAllBag, lookups: TodoLookups): Promise<void>
    setIds(bag: ToggleAllBag, lookups: TodoLookups): Promise<void>
    setUpdatedDateTime(bag: ToggleAllBag, lookups: TodoLookups): Promise<void>
    resolveOutcome(bag: ToggleAllBag, lookups: TodoLookups): Promise<ToggleAllOutcome>
}
