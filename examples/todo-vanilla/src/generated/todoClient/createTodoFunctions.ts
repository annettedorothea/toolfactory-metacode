import type { TodoClientLookups } from './todoClientLookups.js';
import type { CreateTodoBag, CreateTodoOutcome } from './todoClientTypes.js';

export interface CreateTodoFunctions {
    resolveOutcome(bag: CreateTodoBag, lookups: TodoClientLookups): Promise<CreateTodoOutcome>
}
