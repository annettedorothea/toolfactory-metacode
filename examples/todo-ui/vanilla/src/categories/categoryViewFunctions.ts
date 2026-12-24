import type { CategoryViewFunctions } from '../generated/categories/categoryViewFunctions.js';

export const categoryViewFunctions: CategoryViewFunctions = {
    async computeCanManageCategories(bag) {
        bag.canManageCategories = bag.role === 'admin';
    }
};
