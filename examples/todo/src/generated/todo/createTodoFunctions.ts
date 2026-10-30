import type { TodoViews } from './todoPorts.js';
import type { CreateTodoBag, CreateTodoOutcome } from './todoTypes.js';

export interface CreateTodoFunctions {
    pinCreatedAt(bag: CreateTodoBag, views: TodoViews): Promise<string>
    pinTodoId(bag: CreateTodoBag, views: TodoViews): Promise<string>
    choose(bag: CreateTodoBag, views: TodoViews): Promise<CreateTodoOutcome>
}
