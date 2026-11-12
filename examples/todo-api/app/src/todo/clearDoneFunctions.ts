import { invalid } from '../generated/utils/domainError.js';
import type { ClearDoneFunctions } from '../generated/todo/clearDoneFunctions.js';

export const clearDoneFunctions: ClearDoneFunctions = {
    async resolveOutcome(bag, lookups) {
        if (!(await lookups.hasCategory(bag.categoryId))) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
        return 'success';
    }
};
