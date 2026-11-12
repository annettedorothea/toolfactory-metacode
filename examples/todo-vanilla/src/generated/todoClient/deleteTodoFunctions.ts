import type { TodoClientLookups } from './todoClientLookups.js';
import type { DeleteTodoBag, DeleteTodoOutcome } from './todoClientTypes.js';

export interface DeleteTodoFunctions {
    resolveOutcome(bag: DeleteTodoBag, lookups: TodoClientLookups): Promise<DeleteTodoOutcome>
}
