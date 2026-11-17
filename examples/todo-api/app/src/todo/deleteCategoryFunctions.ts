import { invalid, unauthenticated } from '../generated/utils/domainError.js';
import type { DeleteCategoryFunctions } from '../generated/todo/deleteCategoryFunctions.js';
import { DEMO_API_KEY } from './demoApiKey.js';

export const deleteCategoryFunctions: DeleteCategoryFunctions = {
    async ensureCanDelete(bag) {
        if (bag.credential !== DEMO_API_KEY) {
            unauthenticated(bag, 'category mutations require X-Api-Key demo-api-key');
        }
        if (!bag.categoryExists) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
    }
};
