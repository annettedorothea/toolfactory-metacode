import type { EnsureCategoryFunctions } from '../generated/todoClient/ensureCategoryFunctions.js';

export const ensureCategoryFunctions: EnsureCategoryFunctions = {
    async resolve(bag, _lookups, gateways) {
        await gateways.apiCreateCategory(bag.categoryId);
        return 'success';
    }
};
