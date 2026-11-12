import type { TodoLookups } from './todoLookups.js';
import type { GetAllCategoriesBag } from './todoTypes.js';

export interface GetAllCategoriesFunctions {
    setCategories(bag: GetAllCategoriesBag, lookups: TodoLookups): Promise<void>
}
