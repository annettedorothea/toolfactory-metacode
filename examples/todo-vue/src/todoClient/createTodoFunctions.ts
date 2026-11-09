import type { CreateTodoFunctions } from '../generated/todoClient/createTodoFunctions.js';

export const createTodoFunctions: CreateTodoFunctions = {
    async resolve(bag, _lookups, gateways) {
        const description = bag.description.trim();
        if (description.length === 0) {
            return 'empty';
        }
        const dueDate = bag.dueDate.trim().length > 0 ? bag.dueDate.trim() : undefined;
        await gateways.apiCreateTodo(description, bag.categoryId, dueDate);
        return 'success';
    }
};
