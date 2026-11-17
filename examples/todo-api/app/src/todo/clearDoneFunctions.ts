import { invalid } from '../generated/utils/domainError.js';
import type { ClearDoneFunctions } from '../generated/todo/clearDoneFunctions.js';

export const clearDoneFunctions: ClearDoneFunctions = {
    async ensureCategoryPresent(bag) {
        if (!bag.categoryExists) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
    }
};
