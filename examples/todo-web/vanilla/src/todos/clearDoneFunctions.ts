import type { ClearDoneFunctions } from '../generated/todos/clearDoneFunctions.js';

export const clearDoneFunctions: ClearDoneFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
