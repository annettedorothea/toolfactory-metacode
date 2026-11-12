import type { TodoLookups } from './todoLookups.js';
import type { GetAllTodosBag } from './todoTypes.js';

export interface GetAllTodosFunctions {
    setTodoList(bag: GetAllTodosBag, lookups: TodoLookups): Promise<void>
}
