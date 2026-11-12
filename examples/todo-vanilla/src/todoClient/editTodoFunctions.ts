import type { EditTodoFunctions } from '../generated/todoClient/editTodoFunctions.js';

export const editTodoFunctions: EditTodoFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
