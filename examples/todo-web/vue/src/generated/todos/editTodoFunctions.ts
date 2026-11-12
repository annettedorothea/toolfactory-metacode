import type { TodosLookups } from './todosLookups.js';
import type { EditTodoBag, EditTodoOutcome } from './todosTypes.js';

export interface EditTodoFunctions {
    resolveOutcome(bag: EditTodoBag, lookups: TodosLookups): Promise<EditTodoOutcome>
}
