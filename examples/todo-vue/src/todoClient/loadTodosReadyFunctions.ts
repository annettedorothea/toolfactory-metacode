import type { LoadTodosReadyFunctions } from '../generated/todoClient/loadTodosReadyFunctions.js';

export const loadTodosReadyFunctions: LoadTodosReadyFunctions = {
    async resolve(bag, _lookups, gateways) {
        const result = await gateways.fetchTodos(bag.categoryId);
        bag.todoList = result.todoList;
        return 'ok';
    }
};
