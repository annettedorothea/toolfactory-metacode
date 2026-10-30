import type { TodoViews } from './todoPorts.js';
import type { ListTodosBag } from './todoTypes.js';

export interface ListTodosFunctions {
    read(bag: ListTodosBag, views: TodoViews): Promise<void>
}
