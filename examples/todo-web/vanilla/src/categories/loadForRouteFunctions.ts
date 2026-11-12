import type { LoadForRouteFunctions } from '../generated/categories/loadForRouteFunctions.js';

const DEFAULT_NAME = 'defaultCategory';

export const loadForRouteFunctions: LoadForRouteFunctions = {
    async setCategories(bag, _lookups) {
        bag.categories = bag.categoriesResult!.categories;
    },
    async setCategoryId(bag, _lookups) {
        const requested = bag.categoryName.trim() || DEFAULT_NAME;
        const categories = bag.categories!;
        const category =
            categories.find((c) => c.name === requested) ??
            categories.find((c) => c.name === DEFAULT_NAME) ??
            categories[0];
        if (!category) {
            throw new Error('no categories available');
        }
        bag.categoryId = category.categoryId;
        bag.categoryName = category.name;
    },
    async resolveOutcome(_bag, _lookups) {
        return 'ok';
    }
};
