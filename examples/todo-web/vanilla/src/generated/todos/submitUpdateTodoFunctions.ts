import type { TodosLookups } from './todosLookups.js';
import type { SubmitUpdateTodoBag, SubmitUpdateTodoOutcome } from './todosTypes.js';

export interface SubmitUpdateTodoFunctions {
    resolveOutcome(bag: SubmitUpdateTodoBag, lookups: TodosLookups): Promise<SubmitUpdateTodoOutcome>
}
