import type { TodosLookups } from './todosLookups.js';
import type { EditedTodoKeyPressedBag, EditedTodoKeyPressedOutcome } from './todosTypes.js';

export interface EditedTodoKeyPressedFunctions {
    resolveOutcome(bag: EditedTodoKeyPressedBag, lookups: TodosLookups): Promise<EditedTodoKeyPressedOutcome>
}
