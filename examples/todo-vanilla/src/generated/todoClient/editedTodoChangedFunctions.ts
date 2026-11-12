import type { TodoClientLookups } from './todoClientLookups.js';
import type { EditedTodoChangedBag, EditedTodoChangedOutcome } from './todoClientTypes.js';

export interface EditedTodoChangedFunctions {
    resolveOutcome(bag: EditedTodoChangedBag, lookups: TodoClientLookups): Promise<EditedTodoChangedOutcome>
}
