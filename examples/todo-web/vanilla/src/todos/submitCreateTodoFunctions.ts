import type { SubmitCreateTodoFunctions } from '../generated/todos/submitCreateTodoFunctions.js';

export const submitCreateTodoFunctions: SubmitCreateTodoFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
