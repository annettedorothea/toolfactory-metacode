import type { EditedTodoDueDateChangedFunctions } from '../generated/todoClient/editedTodoDueDateChangedFunctions.js';

export const editedTodoDueDateChangedFunctions: EditedTodoDueDateChangedFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
