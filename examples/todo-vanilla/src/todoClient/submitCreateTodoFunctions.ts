import type { SubmitCreateTodoFunctions } from '../generated/todoClient/submitCreateTodoFunctions.js';

export const submitCreateTodoFunctions: SubmitCreateTodoFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
