import type { TodoLookups } from './todoLookups.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from './todoTypes.js';

export interface UpdateTodoFunctions {
    setUpdatedDateTime(bag: UpdateTodoBag, lookups: TodoLookups): Promise<void>
    resolveOutcome(bag: UpdateTodoBag, lookups: TodoLookups): Promise<UpdateTodoOutcome>
}
