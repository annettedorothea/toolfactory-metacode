import type { TodoClientLookups } from './todoClientLookups.js';
import type { ReloadTodosBag, ReloadTodosOutcome } from './todoClientTypes.js';

export interface ReloadTodosFunctions {
    setTodoList(bag: ReloadTodosBag, lookups: TodoClientLookups): Promise<void>
    resolveOutcome(bag: ReloadTodosBag, lookups: TodoClientLookups): Promise<ReloadTodosOutcome>
}
