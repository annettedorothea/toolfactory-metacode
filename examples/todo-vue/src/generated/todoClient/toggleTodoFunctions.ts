import type { TodoClientLookups } from './todoClientLookups.js';
import type { ToggleTodoBag, ToggleTodoOutcome } from './todoClientTypes.js';

export interface ToggleTodoFunctions {
    resolveOutcome(bag: ToggleTodoBag, lookups: TodoClientLookups): Promise<ToggleTodoOutcome>
}
