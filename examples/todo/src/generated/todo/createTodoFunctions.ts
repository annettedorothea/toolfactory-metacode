import type { TodoViews } from './todoPorts.js';
import type { CreateTodoBag, CreateTodoOutcome } from './todoTypes.js';

/** Generated contract for handwritten createTodo logic. */
export interface CreateTodoFunctions {
    pinCreatedAt(bag: CreateTodoBag, views: TodoViews): string
    choose(bag: CreateTodoBag, views: TodoViews): CreateTodoOutcome
}
