import type { DeleteCategoryBag } from './todoTypes.js';

export interface DeleteCategoryFunctions {
    ensureCanDelete(bag: DeleteCategoryBag): Promise<void>
}
