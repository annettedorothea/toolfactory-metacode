import type { Journal } from '../journal/journal.js';
import type { Runtime } from '../utils/runtime.js';
import type { Transaction } from '../utils/transaction.js';
import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { TodoClientEffects } from './todoClientEffects.js';
import { executeInit } from './commands/init.js';
import type { InitBag } from './todoClientTypes.js';
import { executeLoadTodos } from './commands/loadTodos.js';
import type { LoadTodosBag } from './todoClientTypes.js';
import { executeEnsureCategory } from './commands/ensureCategory.js';
import type { EnsureCategoryBag } from './todoClientTypes.js';
import { executeLoadTodosReady } from './commands/loadTodosReady.js';
import type { LoadTodosReadyBag } from './todoClientTypes.js';
import { executeChangeFilter } from './commands/changeFilter.js';
import type { ChangeFilterBag } from './todoClientTypes.js';
import { executeNewTodoChanged } from './commands/newTodoChanged.js';
import type { NewTodoChangedBag } from './todoClientTypes.js';
import { executeNewTodoKeyPressed } from './commands/newTodoKeyPressed.js';
import type { NewTodoKeyPressedBag } from './todoClientTypes.js';
import { executeCreateTodo } from './commands/createTodo.js';
import type { CreateTodoBag } from './todoClientTypes.js';
import { executeToggleTodo } from './commands/toggleTodo.js';
import type { ToggleTodoBag } from './todoClientTypes.js';
import { executeToggleAll } from './commands/toggleAll.js';
import type { ToggleAllBag } from './todoClientTypes.js';
import { executeEditTodo } from './commands/editTodo.js';
import type { EditTodoBag } from './todoClientTypes.js';
import { executeEditedTodoChanged } from './commands/editedTodoChanged.js';
import type { EditedTodoChangedBag } from './todoClientTypes.js';
import { executeEditedTodoKeyPressed } from './commands/editedTodoKeyPressed.js';
import type { EditedTodoKeyPressedBag } from './todoClientTypes.js';
import { executeUpdateTodo } from './commands/updateTodo.js';
import type { UpdateTodoBag } from './todoClientTypes.js';
import { executeDeleteTodo } from './commands/deleteTodo.js';
import type { DeleteTodoBag } from './todoClientTypes.js';
import { executeClearDone } from './commands/clearDone.js';
import type { ClearDoneBag } from './todoClientTypes.js';

export type TodoClientDispatchDeps = Runtime & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    transaction: Transaction
};

export async function dispatch(
    op: string,
    bag: unknown,
    deps: TodoClientDispatchDeps
): Promise<unknown> {
    if (op === 'init') {
        return executeInit(bag as InitBag, deps);
    }
    if (op === 'loadTodos') {
        return executeLoadTodos(bag as LoadTodosBag, deps);
    }
    if (op === 'ensureCategory') {
        return executeEnsureCategory(bag as EnsureCategoryBag, deps);
    }
    if (op === 'loadTodosReady') {
        return executeLoadTodosReady(bag as LoadTodosReadyBag, deps);
    }
    if (op === 'changeFilter') {
        return executeChangeFilter(bag as ChangeFilterBag, deps);
    }
    if (op === 'newTodoChanged') {
        return executeNewTodoChanged(bag as NewTodoChangedBag, deps);
    }
    if (op === 'newTodoKeyPressed') {
        return executeNewTodoKeyPressed(bag as NewTodoKeyPressedBag, deps);
    }
    if (op === 'createTodo') {
        return executeCreateTodo(bag as CreateTodoBag, deps);
    }
    if (op === 'toggleTodo') {
        return executeToggleTodo(bag as ToggleTodoBag, deps);
    }
    if (op === 'toggleAll') {
        return executeToggleAll(bag as ToggleAllBag, deps);
    }
    if (op === 'editTodo') {
        return executeEditTodo(bag as EditTodoBag, deps);
    }
    if (op === 'editedTodoChanged') {
        return executeEditedTodoChanged(bag as EditedTodoChangedBag, deps);
    }
    if (op === 'editedTodoKeyPressed') {
        return executeEditedTodoKeyPressed(bag as EditedTodoKeyPressedBag, deps);
    }
    if (op === 'updateTodo') {
        return executeUpdateTodo(bag as UpdateTodoBag, deps);
    }
    if (op === 'deleteTodo') {
        return executeDeleteTodo(bag as DeleteTodoBag, deps);
    }
    if (op === 'clearDone') {
        return executeClearDone(bag as ClearDoneBag, deps);
    }
    throw new Error(`No dispatch handler for '${op}'`);
}
