import type { TodoViewBag } from './todosTypes.js';

export interface TodoViewFunctions {
    computeVisibleTodos(bag: TodoViewBag): Promise<void>
    computeItemsLeftLabel(bag: TodoViewBag): Promise<void>
    computeAllDone(bag: TodoViewBag): Promise<void>
    computeCanCreateOwn(bag: TodoViewBag): Promise<void>
    computeCanAssignOthers(bag: TodoViewBag): Promise<void>
}
