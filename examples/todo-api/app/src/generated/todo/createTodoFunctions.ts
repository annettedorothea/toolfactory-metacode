import type { TodoLookups } from './todoLookups.js';
import type { CreateTodoBag, CreateTodoOutcome } from './todoTypes.js';

export interface CreateTodoFunctions {
    setDone(bag: CreateTodoBag, lookups: TodoLookups): Promise<void>
    setCreatedDateTime(bag: CreateTodoBag, lookups: TodoLookups): Promise<void>
    resolveOutcome(bag: CreateTodoBag, lookups: TodoLookups): Promise<CreateTodoOutcome>
}
