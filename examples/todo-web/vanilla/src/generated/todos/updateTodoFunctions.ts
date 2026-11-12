import type { TodosLookups } from './todosLookups.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from './todosTypes.js';

export interface UpdateTodoFunctions {
    resolveOutcome(bag: UpdateTodoBag, lookups: TodosLookups): Promise<UpdateTodoOutcome>
}
