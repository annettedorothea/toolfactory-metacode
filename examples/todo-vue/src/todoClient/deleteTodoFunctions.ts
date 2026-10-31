import type { DeleteTodoFunctions } from '../generated/todoClient/deleteTodoFunctions.js';

export const deleteTodoFunctions: DeleteTodoFunctions = {
    async resolve(bag, _lookups, gateways) {
        await gateways.apiDeleteTodo(bag.todoId);
        return 'success';
    }
};
