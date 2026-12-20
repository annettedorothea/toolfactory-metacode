import type { GetAllTodosBag } from './todoTypes.js';

export interface GetAllTodosFunctions {
    ensureCategoryPresent(bag: GetAllTodosBag): Promise<void>
    computeTodoList(bag: GetAllTodosBag): Promise<void>
}
