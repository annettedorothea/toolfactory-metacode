import type { TodoLookups } from './todoLookups.js';
import type { ToggleTodoBag, ToggleTodoOutcome } from './todoTypes.js';

export interface ToggleTodoFunctions {
    setDone(bag: ToggleTodoBag, lookups: TodoLookups): Promise<void>
    setUpdatedDateTime(bag: ToggleTodoBag, lookups: TodoLookups): Promise<void>
    resolveOutcome(bag: ToggleTodoBag, lookups: TodoLookups): Promise<ToggleTodoOutcome>
}
