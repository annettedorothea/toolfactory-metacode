import type { SubmitCreateCategoryFunctions } from '../generated/categories/submitCreateCategoryFunctions.js';

export const submitCreateCategoryFunctions: SubmitCreateCategoryFunctions = {
    async setCategoryId(bag, _lookups) {
        bag.categoryId = bag.created!.categoryId;
    },
    async setCategoryName(bag, _lookups) {
        bag.categoryName = bag.created!.name;
    },
    async setCategories(bag, _lookups) {
        bag.categories = bag.categoriesResult!.categories;
    },
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
