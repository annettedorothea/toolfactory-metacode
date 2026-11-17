import type { CreateCategoryBag, CreateCategoryOutcome } from './categoriesTypes.js';

export interface CreateCategoryFunctions {
    resolveOutcome(bag: CreateCategoryBag): Promise<CreateCategoryOutcome>
}
