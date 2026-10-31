import type { LoadTodosFunctions } from '../generated/todoClient/loadTodosFunctions.js';

export const loadTodosFunctions: LoadTodosFunctions = {
    async resolve(bag, _lookups, gateways) {
        const result = await gateways.fetchTodos(bag.categoryId);
        bag.found = result.found;
        bag.todoList = result.todoList;
        return result.found ? 'ok' : 'missing';
    }
};
