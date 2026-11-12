import type { TodosLookups } from './todosLookups.js';
import type { NewTodoAssigneeChangedBag, NewTodoAssigneeChangedOutcome } from './todosTypes.js';

export interface NewTodoAssigneeChangedFunctions {
    resolveOutcome(bag: NewTodoAssigneeChangedBag, lookups: TodosLookups): Promise<NewTodoAssigneeChangedOutcome>
}
