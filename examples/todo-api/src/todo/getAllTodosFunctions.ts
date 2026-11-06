import type { GetAllTodosFunctions } from '../generated/todo/getAllTodosFunctions.js';

export const getAllTodosFunctions: GetAllTodosFunctions = {
    async query(bag, lookups, _gateways) {
        bag.todoList = await lookups.itemsByCategory(bag.categoryId);
    }
};
