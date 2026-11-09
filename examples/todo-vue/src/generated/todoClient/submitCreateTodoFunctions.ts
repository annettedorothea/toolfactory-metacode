import type { TodoClientLookups } from './todoClientLookups.js';
import type { SubmitCreateTodoBag, SubmitCreateTodoOutcome } from './todoClientTypes.js';

export interface SubmitCreateTodoFunctions {
    resolveOutcome(bag: SubmitCreateTodoBag, lookups: TodoClientLookups): Promise<SubmitCreateTodoOutcome>
}
