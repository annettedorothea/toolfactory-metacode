import type { TodoClientLookups } from './todoClientLookups.js';
import type { EditedTodoKeyPressedBag, EditedTodoKeyPressedOutcome } from './todoClientTypes.js';

export interface EditedTodoKeyPressedFunctions {
    resolveOutcome(bag: EditedTodoKeyPressedBag, lookups: TodoClientLookups): Promise<EditedTodoKeyPressedOutcome>
}
