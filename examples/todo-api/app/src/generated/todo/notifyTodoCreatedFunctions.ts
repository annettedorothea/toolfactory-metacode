import type { TodoLookups } from './todoLookups.js';
import type { NotifyTodoCreatedBag, NotifyTodoCreatedOutcome } from './todoTypes.js';

export interface NotifyTodoCreatedFunctions {
    resolveOutcome(bag: NotifyTodoCreatedBag, lookups: TodoLookups): Promise<NotifyTodoCreatedOutcome>
}
