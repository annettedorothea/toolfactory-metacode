import type { NewTodoKeyPressedBag, NewTodoKeyPressedOutcome } from './todosTypes.js';

export interface NewTodoKeyPressedFunctions {
    resolveOutcome(bag: NewTodoKeyPressedBag): Promise<NewTodoKeyPressedOutcome>
}
