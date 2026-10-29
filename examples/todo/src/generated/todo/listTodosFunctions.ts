import type { TodoViews } from './todoPorts.js';
import type { ListTodosBag } from './todoTypes.js';

/** Generated contract for handwritten listTodos logic. */
export interface ListTodosFunctions {
    read(bag: ListTodosBag, views: TodoViews): Promise<void>
}
