import type { InitFunctions } from '../generated/commons/initFunctions.js';

export const initFunctions: InitFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
