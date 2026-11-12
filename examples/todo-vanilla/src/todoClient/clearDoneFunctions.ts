import type { ClearDoneFunctions } from '../generated/todoClient/clearDoneFunctions.js';

export const clearDoneFunctions: ClearDoneFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
