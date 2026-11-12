import type { ChangeFilterFunctions } from '../generated/commons/changeFilterFunctions.js';

export const changeFilterFunctions: ChangeFilterFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
