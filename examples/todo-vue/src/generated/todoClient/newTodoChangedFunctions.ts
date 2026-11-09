import type { TodoClientLookups } from './todoClientLookups.js';
import type { NewTodoChangedBag, NewTodoChangedOutcome } from './todoClientTypes.js';

export interface NewTodoChangedFunctions {
    resolveOutcome(bag: NewTodoChangedBag, lookups: TodoClientLookups): Promise<NewTodoChangedOutcome>
}
