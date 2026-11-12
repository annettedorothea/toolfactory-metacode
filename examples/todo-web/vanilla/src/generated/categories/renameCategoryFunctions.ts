import type { CategoriesLookups } from './categoriesLookups.js';
import type { RenameCategoryBag, RenameCategoryOutcome } from './categoriesTypes.js';

export interface RenameCategoryFunctions {
    resolveOutcome(bag: RenameCategoryBag, lookups: CategoriesLookups): Promise<RenameCategoryOutcome>
}
