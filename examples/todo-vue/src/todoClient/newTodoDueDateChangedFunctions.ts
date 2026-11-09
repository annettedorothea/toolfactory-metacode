import type { NewTodoDueDateChangedFunctions } from '../generated/todoClient/newTodoDueDateChangedFunctions.js';

export const newTodoDueDateChangedFunctions: NewTodoDueDateChangedFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
