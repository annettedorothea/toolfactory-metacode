import type { TodoClientLookups } from './todoClientLookups.js';
import type { RemoveCategoryBag, RemoveCategoryOutcome } from './todoClientTypes.js';

export interface RemoveCategoryFunctions {
    setCategories(bag: RemoveCategoryBag, lookups: TodoClientLookups): Promise<void>
    setCategoryId(bag: RemoveCategoryBag, lookups: TodoClientLookups): Promise<void>
    setCategoryName(bag: RemoveCategoryBag, lookups: TodoClientLookups): Promise<void>
    setTodoList(bag: RemoveCategoryBag, lookups: TodoClientLookups): Promise<void>
    resolveOutcome(bag: RemoveCategoryBag, lookups: TodoClientLookups): Promise<RemoveCategoryOutcome>
}
