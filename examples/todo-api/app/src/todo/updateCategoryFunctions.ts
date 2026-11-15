import { conflict, invalid, unauthenticated } from '../generated/utils/domainError.js';
import type { UpdateCategoryFunctions } from '../generated/todo/updateCategoryFunctions.js';
import { DEMO_API_KEY } from './demoApiKey.js';

export const updateCategoryFunctions: UpdateCategoryFunctions = {
    async resolveOutcome(bag, lookups) {
        if (bag.credential !== DEMO_API_KEY) {
            unauthenticated(bag, 'category mutations require X-Api-Key demo-api-key');
        }
        if (!(await lookups.hasCategory(bag.categoryId))) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
        const existing = await lookups.categoryByName(bag.name);
        if (existing.found && existing.category?.categoryId !== bag.categoryId) {
            conflict(bag, `category name ${bag.name} already exists.`);
        }
        return 'success';
    }
};
