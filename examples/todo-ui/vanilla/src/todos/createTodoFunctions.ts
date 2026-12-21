import type { CreateTodoFunctions } from '../generated/todos/createTodoFunctions.js';

export const createTodoFunctions: CreateTodoFunctions = {
    async resolveOutcome(bag) {
        if ((bag.description ?? '').trim().length === 0) {
            return 'empty';
        }
        return 'success';
    }
};
