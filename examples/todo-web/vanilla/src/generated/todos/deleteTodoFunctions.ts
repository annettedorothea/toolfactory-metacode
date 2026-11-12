import type { TodosLookups } from './todosLookups.js';
import type { DeleteTodoBag, DeleteTodoOutcome } from './todosTypes.js';

export interface DeleteTodoFunctions {
    resolveOutcome(bag: DeleteTodoBag, lookups: TodosLookups): Promise<DeleteTodoOutcome>
}
