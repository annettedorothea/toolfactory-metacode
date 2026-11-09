import type { CreateTodoFunctions } from '../generated/todoClient/createTodoFunctions.js';

export const createTodoFunctions: CreateTodoFunctions = {
    async resolveOutcome(bag, _lookups) {
        if (bag.description.trim().length === 0) {
            return 'empty';
        }
        return 'success';
    }
};
