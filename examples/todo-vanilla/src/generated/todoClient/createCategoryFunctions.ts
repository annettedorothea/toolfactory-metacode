import type { TodoClientLookups } from './todoClientLookups.js';
import type { CreateCategoryBag, CreateCategoryOutcome } from './todoClientTypes.js';

export interface CreateCategoryFunctions {
    resolveOutcome(bag: CreateCategoryBag, lookups: TodoClientLookups): Promise<CreateCategoryOutcome>
}
