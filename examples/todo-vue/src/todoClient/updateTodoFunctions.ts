import type { UpdateTodoFunctions } from '../generated/todoClient/updateTodoFunctions.js';

export const updateTodoFunctions: UpdateTodoFunctions = {
    async resolve(bag, _lookups, gateways) {
        const description = bag.description.trim();
        if (description.length === 0) {
            return 'empty';
        }
        await gateways.apiUpdateTodo(bag.todoId, description, bag.dueDate.trim());
        return 'success';
    }
};
