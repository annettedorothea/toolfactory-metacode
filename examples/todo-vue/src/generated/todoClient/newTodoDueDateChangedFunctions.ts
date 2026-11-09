import type { TodoClientLookups } from './todoClientLookups.js';
import type { NewTodoDueDateChangedBag, NewTodoDueDateChangedOutcome } from './todoClientTypes.js';

export interface NewTodoDueDateChangedFunctions {
    resolveOutcome(bag: NewTodoDueDateChangedBag, lookups: TodoClientLookups): Promise<NewTodoDueDateChangedOutcome>
}
