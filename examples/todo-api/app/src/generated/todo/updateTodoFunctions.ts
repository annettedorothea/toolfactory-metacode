import type { UpdateTodoBag } from './todoTypes.js';

export interface UpdateTodoFunctions {
    ensureTodoPresent(bag: UpdateTodoBag): Promise<void>
    ensureDueDateValid(bag: UpdateTodoBag): Promise<void>
}
