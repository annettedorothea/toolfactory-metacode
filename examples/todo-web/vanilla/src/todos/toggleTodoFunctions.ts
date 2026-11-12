import type { ToggleTodoFunctions } from '../generated/todos/toggleTodoFunctions.js';

export const toggleTodoFunctions: ToggleTodoFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
