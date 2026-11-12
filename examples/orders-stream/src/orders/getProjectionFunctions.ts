import type { GetProjectionFunctions } from '../generated/orders/getProjectionFunctions.js';

export const getProjectionFunctions: GetProjectionFunctions = {
    async setTotals(bag, lookups) {
        bag.totals = await lookups.allTotals();
    }
};
