import type { UpdateTodoFunctions } from '../generated/todos/updateTodoFunctions.js';

export const updateTodoFunctions: UpdateTodoFunctions = {
    async resolveOutcome(bag, _lookups) {
        if (bag.description.trim().length === 0) {
            return 'empty';
        }
        return 'success';
    }
};
