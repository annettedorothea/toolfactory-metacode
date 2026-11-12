import type { TodoLookups } from './todoLookups.js';
import type { DeleteCategoryBag, DeleteCategoryOutcome } from './todoTypes.js';

export interface DeleteCategoryFunctions {
    resolveOutcome(bag: DeleteCategoryBag, lookups: TodoLookups): Promise<DeleteCategoryOutcome>
}
