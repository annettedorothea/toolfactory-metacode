import type { TodoClientLookups } from './todoClientLookups.js';
import type { SubmitRenameCategoryBag, SubmitRenameCategoryOutcome } from './todoClientTypes.js';

export interface SubmitRenameCategoryFunctions {
    setCategoryId(bag: SubmitRenameCategoryBag, lookups: TodoClientLookups): Promise<void>
    setCategories(bag: SubmitRenameCategoryBag, lookups: TodoClientLookups): Promise<void>
    setCategoryName(bag: SubmitRenameCategoryBag, lookups: TodoClientLookups): Promise<void>
    setTodoList(bag: SubmitRenameCategoryBag, lookups: TodoClientLookups): Promise<void>
    resolveOutcome(bag: SubmitRenameCategoryBag, lookups: TodoClientLookups): Promise<SubmitRenameCategoryOutcome>
}
