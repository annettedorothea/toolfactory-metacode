import type { ToggleTodoFunctions } from '../generated/todoClient/toggleTodoFunctions.js';

export const toggleTodoFunctions: ToggleTodoFunctions = {
    async resolve(bag, _lookups, gateways) {
        await gateways.apiToggleTodo(bag.todoId);
        return 'success';
    }
};
