import type { GetAllCategoriesFunctions } from '../generated/todo/getAllCategoriesFunctions.js';

export const getAllCategoriesFunctions: GetAllCategoriesFunctions = {
    async query(bag, lookups, _gateways) {
        bag.categories = await lookups.allCategories();
    }
};
