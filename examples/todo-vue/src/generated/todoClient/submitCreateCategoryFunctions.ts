import type { TodoClientLookups } from './todoClientLookups.js';
import type { SubmitCreateCategoryBag, SubmitCreateCategoryOutcome } from './todoClientTypes.js';

export interface SubmitCreateCategoryFunctions {
    setCategoryId(bag: SubmitCreateCategoryBag, lookups: TodoClientLookups): Promise<void>
    setCategoryName(bag: SubmitCreateCategoryBag, lookups: TodoClientLookups): Promise<void>
    setCategories(bag: SubmitCreateCategoryBag, lookups: TodoClientLookups): Promise<void>
    setTodoList(bag: SubmitCreateCategoryBag, lookups: TodoClientLookups): Promise<void>
    resolveOutcome(bag: SubmitCreateCategoryBag, lookups: TodoClientLookups): Promise<SubmitCreateCategoryOutcome>
}
