import type { TodosLookups } from './todosLookups.js';
import type { SubmitCreateTodoBag, SubmitCreateTodoOutcome } from './todosTypes.js';

export interface SubmitCreateTodoFunctions {
    resolveOutcome(bag: SubmitCreateTodoBag, lookups: TodosLookups): Promise<SubmitCreateTodoOutcome>
}
