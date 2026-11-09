import type { TodoClientLookups } from './todoClientLookups.js';
import type { LoadAppBag, LoadAppOutcome } from './todoClientTypes.js';

export interface LoadAppFunctions {
    setCategories(bag: LoadAppBag, lookups: TodoClientLookups): Promise<void>
    setCategoryId(bag: LoadAppBag, lookups: TodoClientLookups): Promise<void>
    setTodoList(bag: LoadAppBag, lookups: TodoClientLookups): Promise<void>
    resolveOutcome(bag: LoadAppBag, lookups: TodoClientLookups): Promise<LoadAppOutcome>
}
