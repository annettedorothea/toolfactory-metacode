import type { TodoLookups } from './todoLookups.js';
import type { UpdateCategoryBag, UpdateCategoryOutcome } from './todoTypes.js';

export interface UpdateCategoryFunctions {
    resolveOutcome(bag: UpdateCategoryBag, lookups: TodoLookups): Promise<UpdateCategoryOutcome>
}
