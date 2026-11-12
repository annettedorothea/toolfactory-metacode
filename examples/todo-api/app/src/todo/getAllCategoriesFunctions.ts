import type { GetAllCategoriesFunctions } from '../generated/todo/getAllCategoriesFunctions.js';

export const getAllCategoriesFunctions: GetAllCategoriesFunctions = {
    async setCategories(bag, lookups) {
        bag.categories = await lookups.allCategories();
    }
};
