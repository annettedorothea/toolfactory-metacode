import type { NewTodoDueDateChangedFunctions } from '../generated/todos/newTodoDueDateChangedFunctions.js';

export const newTodoDueDateChangedFunctions: NewTodoDueDateChangedFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
