import type { TodosLookups } from './todosLookups.js';
import type { EditedTodoChangedBag, EditedTodoChangedOutcome } from './todosTypes.js';

export interface EditedTodoChangedFunctions {
    resolveOutcome(bag: EditedTodoChangedBag, lookups: TodosLookups): Promise<EditedTodoChangedOutcome>
}
