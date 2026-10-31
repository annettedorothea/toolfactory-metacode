import type { CreateTodoFunctions } from '../generated/todoClient/createTodoFunctions.js';

export const createTodoFunctions: CreateTodoFunctions = {
    async resolve(bag, _lookups, gateways) {
        const description = bag.description.trim();
        if (description.length === 0) {
            return 'empty';
        }
        await gateways.apiCreateTodo(description, bag.categoryId);
        return 'success';
    }
};
