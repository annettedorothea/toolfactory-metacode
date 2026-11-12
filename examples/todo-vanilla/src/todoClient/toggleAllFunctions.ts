import type { ToggleAllFunctions } from '../generated/todoClient/toggleAllFunctions.js';

export const toggleAllFunctions: ToggleAllFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
