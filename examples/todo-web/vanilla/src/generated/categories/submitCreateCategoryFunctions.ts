import type { CategoriesLookups } from './categoriesLookups.js';
import type { SubmitCreateCategoryBag, SubmitCreateCategoryOutcome } from './categoriesTypes.js';

export interface SubmitCreateCategoryFunctions {
    setCategoryId(bag: SubmitCreateCategoryBag, lookups: CategoriesLookups): Promise<void>
    setCategoryName(bag: SubmitCreateCategoryBag, lookups: CategoriesLookups): Promise<void>
    setCategories(bag: SubmitCreateCategoryBag, lookups: CategoriesLookups): Promise<void>
    resolveOutcome(bag: SubmitCreateCategoryBag, lookups: CategoriesLookups): Promise<SubmitCreateCategoryOutcome>
}
