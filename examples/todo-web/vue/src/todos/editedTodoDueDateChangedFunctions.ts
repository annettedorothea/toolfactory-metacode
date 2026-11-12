import type { EditedTodoDueDateChangedFunctions } from '../generated/todos/editedTodoDueDateChangedFunctions.js';

export const editedTodoDueDateChangedFunctions: EditedTodoDueDateChangedFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
