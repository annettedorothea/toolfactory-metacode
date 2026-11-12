import type { TodoClientLookups } from './todoClientLookups.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from './todoClientTypes.js';

export interface UpdateTodoFunctions {
    resolveOutcome(bag: UpdateTodoBag, lookups: TodoClientLookups): Promise<UpdateTodoOutcome>
}
