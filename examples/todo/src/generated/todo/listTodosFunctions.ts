import type { TodoLookups } from './todoLookups.js';
import type { ListTodosBag } from './todoTypes.js';

export interface ListTodosFunctions {
    query(bag: ListTodosBag, lookups: TodoLookups): Promise<void>
}
