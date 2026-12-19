import type { UpdateTodoBag, UpdateTodoOutcome } from './todosTypes.js';

export interface UpdateTodoFunctions {
    resolveOutcome(bag: UpdateTodoBag): Promise<UpdateTodoOutcome>
}
