import type { TodosLookups } from './todosLookups.js';
import type { EditedTodoDueDateChangedBag, EditedTodoDueDateChangedOutcome } from './todosTypes.js';

export interface EditedTodoDueDateChangedFunctions {
    resolveOutcome(bag: EditedTodoDueDateChangedBag, lookups: TodosLookups): Promise<EditedTodoDueDateChangedOutcome>
}
