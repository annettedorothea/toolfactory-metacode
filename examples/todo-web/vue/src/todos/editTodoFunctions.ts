import type { EditTodoFunctions } from '../generated/todos/editTodoFunctions.js';

export const editTodoFunctions: EditTodoFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
