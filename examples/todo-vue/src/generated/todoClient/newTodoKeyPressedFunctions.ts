import type { TodoClientLookups } from './todoClientLookups.js';
import type { NewTodoKeyPressedBag, NewTodoKeyPressedOutcome } from './todoClientTypes.js';

export interface NewTodoKeyPressedFunctions {
    resolveOutcome(bag: NewTodoKeyPressedBag, lookups: TodoClientLookups): Promise<NewTodoKeyPressedOutcome>
}
