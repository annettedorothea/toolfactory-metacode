import type { TodoClientLookups } from './todoClientLookups.js';
import type { EditTodoBag, EditTodoOutcome } from './todoClientTypes.js';

export interface EditTodoFunctions {
    resolveOutcome(bag: EditTodoBag, lookups: TodoClientLookups): Promise<EditTodoOutcome>
}
