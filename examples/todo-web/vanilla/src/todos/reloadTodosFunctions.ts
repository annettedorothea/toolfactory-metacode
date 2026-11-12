import type { ReloadTodosFunctions } from '../generated/todos/reloadTodosFunctions.js';

export const reloadTodosFunctions: ReloadTodosFunctions = {
    async setTodoList(bag, _lookups) {
        bag.todoList = bag.todosResult!.todoList;
    },
    async resolveOutcome(_bag, _lookups) {
        return 'ok';
    }
};
