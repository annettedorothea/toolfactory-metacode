import type { TodosLookups } from './todosLookups.js';
import type { CreateTodoBag, CreateTodoOutcome } from './todosTypes.js';

export interface CreateTodoFunctions {
    resolveOutcome(bag: CreateTodoBag, lookups: TodosLookups): Promise<CreateTodoOutcome>
}
