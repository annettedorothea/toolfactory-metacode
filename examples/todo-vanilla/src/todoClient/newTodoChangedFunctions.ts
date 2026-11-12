import type { NewTodoChangedFunctions } from '../generated/todoClient/newTodoChangedFunctions.js';

export const newTodoChangedFunctions: NewTodoChangedFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
