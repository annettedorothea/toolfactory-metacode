import type { UpdateTodoFunctions } from '../generated/todos/updateTodoFunctions.js';

export const updateTodoFunctions: UpdateTodoFunctions = {
    async resolveOutcome(bag) {
        if ((bag.description ?? '').trim().length === 0) {
            return 'empty';
        }
        return 'success';
    }
};
