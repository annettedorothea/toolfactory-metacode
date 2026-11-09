import type { TodoClientLookups } from './todoClientLookups.js';
import type { SelectCategoryBag, SelectCategoryOutcome } from './todoClientTypes.js';

export interface SelectCategoryFunctions {
    setTodoList(bag: SelectCategoryBag, lookups: TodoClientLookups): Promise<void>
    resolveOutcome(bag: SelectCategoryBag, lookups: TodoClientLookups): Promise<SelectCategoryOutcome>
}
