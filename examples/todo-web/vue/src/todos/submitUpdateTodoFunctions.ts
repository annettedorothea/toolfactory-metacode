import type { SubmitUpdateTodoFunctions } from '../generated/todos/submitUpdateTodoFunctions.js';

export const submitUpdateTodoFunctions: SubmitUpdateTodoFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
