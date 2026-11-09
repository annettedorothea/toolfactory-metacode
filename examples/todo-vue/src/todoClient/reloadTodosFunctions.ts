import type { ReloadTodosFunctions } from '../generated/todoClient/reloadTodosFunctions.js';

export const reloadTodosFunctions: ReloadTodosFunctions = {
    async resolve(bag, _lookups, gateways) {
        const result = await gateways.fetchTodos(bag.categoryId);
        bag.todoList = result.todoList;
        return 'ok';
    }
};
