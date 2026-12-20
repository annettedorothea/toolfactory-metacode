import { conflict, invalid, unauthenticated } from '../generated/utils/domainError.js';
import type { UpdateCategoryFunctions } from '../generated/todo/updateCategoryFunctions.js';
import { DEMO_API_KEY } from './demoApiKey.js';
import { requireText } from './requiredText.js';

export const updateCategoryFunctions: UpdateCategoryFunctions = {
    async ensureCanUpdate(bag) {
        if (bag.credential !== DEMO_API_KEY) {
            unauthenticated(bag, 'category mutations require X-Api-Key demo-api-key');
        }
        requireText(bag, bag.categoryId, 'categoryId');
        requireText(bag, bag.name, 'name');
        if (!bag.categoryExists) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
        const existing = bag.existingByName!;
        if (existing.found && existing.category?.categoryId !== bag.categoryId) {
            conflict(bag, `category name ${bag.name} already exists.`);
        }
    }
};
