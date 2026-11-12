import type { TodosLookups } from './todosLookups.js';
import type { NewTodoDueDateChangedBag, NewTodoDueDateChangedOutcome } from './todosTypes.js';

export interface NewTodoDueDateChangedFunctions {
    resolveOutcome(bag: NewTodoDueDateChangedBag, lookups: TodosLookups): Promise<NewTodoDueDateChangedOutcome>
}
