import type { CategoryViewBag } from './categoriesTypes.js';

export interface CategoryViewFunctions {
    computeCanManageCategories(bag: CategoryViewBag): Promise<void>
}
