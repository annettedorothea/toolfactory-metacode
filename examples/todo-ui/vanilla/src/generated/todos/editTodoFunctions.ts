import type { EditTodoBag } from './todosTypes.js';

export interface EditTodoFunctions {
    computeDueDate(bag: EditTodoBag): Promise<void>
}
