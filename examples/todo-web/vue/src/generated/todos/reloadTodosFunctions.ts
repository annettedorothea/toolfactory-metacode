import type { TodosLookups } from './todosLookups.js';
import type { ReloadTodosBag, ReloadTodosOutcome } from './todosTypes.js';

export interface ReloadTodosFunctions {
    setTodoList(bag: ReloadTodosBag, lookups: TodosLookups): Promise<void>
    resolveOutcome(bag: ReloadTodosBag, lookups: TodosLookups): Promise<ReloadTodosOutcome>
}
