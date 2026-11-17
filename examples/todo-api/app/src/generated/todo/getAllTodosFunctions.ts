import type { GetAllTodosBag } from './todoTypes.js';

export interface GetAllTodosFunctions {
    computeTodoList(bag: GetAllTodosBag): Promise<void>
}
