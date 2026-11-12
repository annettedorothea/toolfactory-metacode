import type { CategoriesLookups } from './categoriesLookups.js';
import type { SubmitRenameCategoryBag, SubmitRenameCategoryOutcome } from './categoriesTypes.js';

export interface SubmitRenameCategoryFunctions {
    setCategoryId(bag: SubmitRenameCategoryBag, lookups: CategoriesLookups): Promise<void>
    setCategories(bag: SubmitRenameCategoryBag, lookups: CategoriesLookups): Promise<void>
    setCategoryName(bag: SubmitRenameCategoryBag, lookups: CategoriesLookups): Promise<void>
    resolveOutcome(bag: SubmitRenameCategoryBag, lookups: CategoriesLookups): Promise<SubmitRenameCategoryOutcome>
}
