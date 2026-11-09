import type { SubmitUpdateTodoFunctions } from '../generated/todoClient/submitUpdateTodoFunctions.js';

export const submitUpdateTodoFunctions: SubmitUpdateTodoFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
