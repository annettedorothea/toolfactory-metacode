import type { ChangeFilterFunctions } from '../generated/todoClient/changeFilterFunctions.js';

export const changeFilterFunctions: ChangeFilterFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
