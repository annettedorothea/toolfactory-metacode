import type { LoadAppFunctions } from '../generated/commons/loadAppFunctions.js';

export const loadAppFunctions: LoadAppFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
