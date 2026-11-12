import type { TodoClientLookups } from './todoClientLookups.js';
import type { SubmitUpdateTodoBag, SubmitUpdateTodoOutcome } from './todoClientTypes.js';

export interface SubmitUpdateTodoFunctions {
    resolveOutcome(bag: SubmitUpdateTodoBag, lookups: TodoClientLookups): Promise<SubmitUpdateTodoOutcome>
}
