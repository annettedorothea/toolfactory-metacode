import { invalid } from '../generated/utils/domainError.js';
import type { DeleteCategoryFunctions } from '../generated/todo/deleteCategoryFunctions.js';
import { requireAdmin } from './assertCredential.js';
import { requireText } from './requiredText.js';

export const deleteCategoryFunctions: DeleteCategoryFunctions = {
    async ensureCanDelete(bag) {
        requireAdmin(bag);
        requireText(bag, bag.categoryId, 'categoryId');
        if (!bag.categoryExists) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
    }
};
