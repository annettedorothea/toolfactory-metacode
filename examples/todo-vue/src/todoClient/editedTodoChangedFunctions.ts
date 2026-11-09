import type { EditedTodoChangedFunctions } from '../generated/todoClient/editedTodoChangedFunctions.js';

export const editedTodoChangedFunctions: EditedTodoChangedFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
