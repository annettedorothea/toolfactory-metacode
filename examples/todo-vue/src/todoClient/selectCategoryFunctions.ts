import type { SelectCategoryFunctions } from '../generated/todoClient/selectCategoryFunctions.js';

export const selectCategoryFunctions: SelectCategoryFunctions = {
    async resolve(bag, _lookups, gateways) {
        const result = await gateways.fetchTodos(bag.categoryId);
        bag.todoList = result.todoList;
        return 'ok';
    }
};
