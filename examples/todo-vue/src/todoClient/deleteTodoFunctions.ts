import type { DeleteTodoFunctions } from '../generated/todoClient/deleteTodoFunctions.js';

export const deleteTodoFunctions: DeleteTodoFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
