import type { TodosLookups } from './todosLookups.js';
import type { NewTodoKeyPressedBag, NewTodoKeyPressedOutcome } from './todosTypes.js';

export interface NewTodoKeyPressedFunctions {
    resolveOutcome(bag: NewTodoKeyPressedBag, lookups: TodosLookups): Promise<NewTodoKeyPressedOutcome>
}
