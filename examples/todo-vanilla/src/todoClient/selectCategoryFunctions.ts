import type { SelectCategoryFunctions } from '../generated/todoClient/selectCategoryFunctions.js';

export const selectCategoryFunctions: SelectCategoryFunctions = {
    async setTodoList(bag, _lookups) {
        bag.todoList = bag.todosResult!.todoList;
    },
    async resolveOutcome(_bag, _lookups) {
        return 'ok';
    }
};
