import type { CategoriesLookups } from './categoriesLookups.js';
import type { LoadForRouteBag, LoadForRouteOutcome } from './categoriesTypes.js';

export interface LoadForRouteFunctions {
    setCategories(bag: LoadForRouteBag, lookups: CategoriesLookups): Promise<void>
    setCategoryId(bag: LoadForRouteBag, lookups: CategoriesLookups): Promise<void>
    resolveOutcome(bag: LoadForRouteBag, lookups: CategoriesLookups): Promise<LoadForRouteOutcome>
}
