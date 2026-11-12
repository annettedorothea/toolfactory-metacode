import type { TodosLookups } from './todosLookups.js';
import type { NewTodoChangedBag, NewTodoChangedOutcome } from './todosTypes.js';

export interface NewTodoChangedFunctions {
    resolveOutcome(bag: NewTodoChangedBag, lookups: TodosLookups): Promise<NewTodoChangedOutcome>
}
