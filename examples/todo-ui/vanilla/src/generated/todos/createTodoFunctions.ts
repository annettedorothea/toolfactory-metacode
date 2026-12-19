import type { CreateTodoBag, CreateTodoOutcome } from './todosTypes.js';

export interface CreateTodoFunctions {
    resolveOutcome(bag: CreateTodoBag): Promise<CreateTodoOutcome>
}
