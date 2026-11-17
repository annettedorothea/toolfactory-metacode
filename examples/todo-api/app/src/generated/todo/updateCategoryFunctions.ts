import type { UpdateCategoryBag } from './todoTypes.js';

export interface UpdateCategoryFunctions {
    ensureCanUpdate(bag: UpdateCategoryBag): Promise<void>
}
