import type { TodosLookups } from './todosLookups.js';
import type { ToggleAllBag, ToggleAllOutcome } from './todosTypes.js';

export interface ToggleAllFunctions {
    resolveOutcome(bag: ToggleAllBag, lookups: TodosLookups): Promise<ToggleAllOutcome>
}
