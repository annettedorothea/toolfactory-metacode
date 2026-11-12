import type { TodoLookups } from './todoLookups.js';
import type { DeleteTodoBag, DeleteTodoOutcome } from './todoTypes.js';

export interface DeleteTodoFunctions {
    resolveOutcome(bag: DeleteTodoBag, lookups: TodoLookups): Promise<DeleteTodoOutcome>
}
