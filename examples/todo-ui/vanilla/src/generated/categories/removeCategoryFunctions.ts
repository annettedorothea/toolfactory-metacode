import type { RemoveCategoryBag } from './categoriesTypes.js';

export interface RemoveCategoryFunctions {
    computeCategoryId(bag: RemoveCategoryBag): Promise<void>
}
