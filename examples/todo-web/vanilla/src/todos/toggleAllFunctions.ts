import type { ToggleAllFunctions } from '../generated/todos/toggleAllFunctions.js';

export const toggleAllFunctions: ToggleAllFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
