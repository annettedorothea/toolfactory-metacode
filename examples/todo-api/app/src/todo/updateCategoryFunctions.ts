import { conflict, invalid } from '../generated/utils/domainError.js';
import type { UpdateCategoryFunctions } from '../generated/todo/updateCategoryFunctions.js';
import { requireAdmin } from './assertCredential.js';
import { requireText } from './requiredText.js';

export const updateCategoryFunctions: UpdateCategoryFunctions = {
    async ensureCanUpdate(bag) {
        requireAdmin(bag);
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
