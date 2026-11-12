import type { GetAllTodosFunctions } from '../generated/todo/getAllTodosFunctions.js';

export const getAllTodosFunctions: GetAllTodosFunctions = {
    async setTodoList(bag, lookups) {
        bag.todoList = await lookups.itemsByCategory(bag.categoryId);
    }
};
