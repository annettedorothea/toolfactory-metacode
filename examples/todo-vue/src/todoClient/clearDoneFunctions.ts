import type { ClearDoneFunctions } from '../generated/todoClient/clearDoneFunctions.js';

export const clearDoneFunctions: ClearDoneFunctions = {
    async resolve(bag, _lookups, gateways) {
        await gateways.apiClearDone(bag.categoryId);
        return 'success';
    }
};
