import { invalid } from '../generated/utils/domainError.js';
import type { ClearDoneFunctions } from '../generated/todo/clearDoneFunctions.js';
import { requireText } from './requiredText.js';

export const clearDoneFunctions: ClearDoneFunctions = {
    async ensureCategoryPresent(bag) {
        requireText(bag, bag.categoryId, 'categoryId');
        if (!bag.categoryExists) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
    }
};
