import type { InitFunctions } from '../generated/todoClient/initFunctions.js';

export const initFunctions: InitFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
