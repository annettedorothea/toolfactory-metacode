import type { CategoriesLookups } from './categoriesLookups.js';
import type { RemoveCategoryBag, RemoveCategoryOutcome } from './categoriesTypes.js';

export interface RemoveCategoryFunctions {
    setCategories(bag: RemoveCategoryBag, lookups: CategoriesLookups): Promise<void>
    setCategoryId(bag: RemoveCategoryBag, lookups: CategoriesLookups): Promise<void>
    setCategoryName(bag: RemoveCategoryBag, lookups: CategoriesLookups): Promise<void>
    resolveOutcome(bag: RemoveCategoryBag, lookups: CategoriesLookups): Promise<RemoveCategoryOutcome>
}
