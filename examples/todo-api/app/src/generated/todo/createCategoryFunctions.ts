import type { TodoLookups } from './todoLookups.js';
import type { CreateCategoryBag, CreateCategoryOutcome } from './todoTypes.js';

export interface CreateCategoryFunctions {
    resolveOutcome(bag: CreateCategoryBag, lookups: TodoLookups): Promise<CreateCategoryOutcome>
}
