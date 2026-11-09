import { conflict, invalid } from '../generated/utils/domainError.js';
import type { UpdateCategoryFunctions } from '../generated/todo/updateCategoryFunctions.js';

export const updateCategoryFunctions: UpdateCategoryFunctions = {
    async resolve(bag, lookups, _gateways) {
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
