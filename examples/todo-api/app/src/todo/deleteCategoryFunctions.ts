import { invalid, unauthenticated } from '../generated/utils/domainError.js';
import type { DeleteCategoryFunctions } from '../generated/todo/deleteCategoryFunctions.js';
import { DEMO_API_KEY } from './demoApiKey.js';

export const deleteCategoryFunctions: DeleteCategoryFunctions = {
    async resolveOutcome(bag, lookups) {
        if (bag.credential !== DEMO_API_KEY) {
            unauthenticated(bag, 'category mutations require X-Api-Key demo-api-key');
        }
        if (!(await lookups.hasCategory(bag.categoryId))) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
        return 'success';
    }
};
