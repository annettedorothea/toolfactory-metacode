import { invalid } from '../generated/utils/domainError.js';
import type { DeleteCategoryFunctions } from '../generated/todo/deleteCategoryFunctions.js';

export const deleteCategoryFunctions: DeleteCategoryFunctions = {
    async resolveOutcome(bag, lookups) {
        if (!(await lookups.hasCategory(bag.categoryId))) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
        return 'success';
    }
};
