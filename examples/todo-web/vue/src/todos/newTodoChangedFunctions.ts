import type { NewTodoChangedFunctions } from '../generated/todos/newTodoChangedFunctions.js';

export const newTodoChangedFunctions: NewTodoChangedFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
