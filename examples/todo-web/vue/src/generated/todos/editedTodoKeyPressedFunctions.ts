import type { EditedTodoKeyPressedBag, EditedTodoKeyPressedOutcome } from './todosTypes.js';

export interface EditedTodoKeyPressedFunctions {
    resolveOutcome(bag: EditedTodoKeyPressedBag): Promise<EditedTodoKeyPressedOutcome>
}
