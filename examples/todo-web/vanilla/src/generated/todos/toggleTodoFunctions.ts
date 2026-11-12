import type { TodosLookups } from './todosLookups.js';
import type { ToggleTodoBag, ToggleTodoOutcome } from './todosTypes.js';

export interface ToggleTodoFunctions {
    resolveOutcome(bag: ToggleTodoBag, lookups: TodosLookups): Promise<ToggleTodoOutcome>
}
