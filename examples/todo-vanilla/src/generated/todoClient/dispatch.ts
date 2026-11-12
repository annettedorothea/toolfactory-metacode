import type { Journal } from '../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../utils/runtime.js';
import type { Spawn } from '../utils/spawn.js';
import type { Transaction } from '../utils/transaction.js';
import type { TodoClientModules } from './todoClientApi.js';
import type { TodoClientLookups } from './todoClientLookups.js';
import type { TodoClientGateways } from './todoClientGateways.js';
import type { TodoClientEffects } from './todoClientEffects.js';
import { executeInit } from './commands/init.js';
import type { InitBag } from './todoClientTypes.js';
import { executeLoadApp } from './commands/loadApp.js';
import type { LoadAppBag } from './todoClientTypes.js';
import { executeChangeFilter } from './commands/changeFilter.js';
import type { ChangeFilterBag } from './todoClientTypes.js';
import { executeSelectCategory } from './commands/selectCategory.js';
import type { SelectCategoryBag } from './todoClientTypes.js';
import { executeNewTodoChanged } from './commands/newTodoChanged.js';
import type { NewTodoChangedBag } from './todoClientTypes.js';
import { executeNewTodoDueDateChanged } from './commands/newTodoDueDateChanged.js';
import type { NewTodoDueDateChangedBag } from './todoClientTypes.js';
import { executeNewTodoKeyPressed } from './commands/newTodoKeyPressed.js';
import type { NewTodoKeyPressedBag } from './todoClientTypes.js';
import { executeCreateTodo } from './commands/createTodo.js';
import type { CreateTodoBag } from './todoClientTypes.js';
import { executeSubmitCreateTodo } from './commands/submitCreateTodo.js';
import type { SubmitCreateTodoBag } from './todoClientTypes.js';
import { executeReloadTodos } from './commands/reloadTodos.js';
import type { ReloadTodosBag } from './todoClientTypes.js';
import { executeToggleTodo } from './commands/toggleTodo.js';
import type { ToggleTodoBag } from './todoClientTypes.js';
import { executeToggleAll } from './commands/toggleAll.js';
import type { ToggleAllBag } from './todoClientTypes.js';
import { executeEditTodo } from './commands/editTodo.js';
import type { EditTodoBag } from './todoClientTypes.js';
import { executeEditedTodoChanged } from './commands/editedTodoChanged.js';
import type { EditedTodoChangedBag } from './todoClientTypes.js';
import { executeEditedTodoDueDateChanged } from './commands/editedTodoDueDateChanged.js';
import type { EditedTodoDueDateChangedBag } from './todoClientTypes.js';
import { executeEditedTodoKeyPressed } from './commands/editedTodoKeyPressed.js';
import type { EditedTodoKeyPressedBag } from './todoClientTypes.js';
import { executeUpdateTodo } from './commands/updateTodo.js';
import type { UpdateTodoBag } from './todoClientTypes.js';
import { executeSubmitUpdateTodo } from './commands/submitUpdateTodo.js';
import type { SubmitUpdateTodoBag } from './todoClientTypes.js';
import { executeDeleteTodo } from './commands/deleteTodo.js';
import type { DeleteTodoBag } from './todoClientTypes.js';
import { executeClearDone } from './commands/clearDone.js';
import type { ClearDoneBag } from './todoClientTypes.js';
import { executeNewCategoryChanged } from './commands/newCategoryChanged.js';
import type { NewCategoryChangedBag } from './todoClientTypes.js';
import { executeNewCategoryKeyPressed } from './commands/newCategoryKeyPressed.js';
import type { NewCategoryKeyPressedBag } from './todoClientTypes.js';
import { executeCreateCategory } from './commands/createCategory.js';
import type { CreateCategoryBag } from './todoClientTypes.js';
import { executeSubmitCreateCategory } from './commands/submitCreateCategory.js';
import type { SubmitCreateCategoryBag } from './todoClientTypes.js';
import { executeEditCategory } from './commands/editCategory.js';
import type { EditCategoryBag } from './todoClientTypes.js';
import { executeEditedCategoryChanged } from './commands/editedCategoryChanged.js';
import type { EditedCategoryChangedBag } from './todoClientTypes.js';
import { executeEditedCategoryKeyPressed } from './commands/editedCategoryKeyPressed.js';
import type { EditedCategoryKeyPressedBag } from './todoClientTypes.js';
import { executeRenameCategory } from './commands/renameCategory.js';
import type { RenameCategoryBag } from './todoClientTypes.js';
import { executeSubmitRenameCategory } from './commands/submitRenameCategory.js';
import type { SubmitRenameCategoryBag } from './todoClientTypes.js';
import { executeRemoveCategory } from './commands/removeCategory.js';
import type { RemoveCategoryBag } from './todoClientTypes.js';

export type TodoClientDispatchDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export async function dispatch(
    op: string,
    bag: unknown,
    deps: TodoClientDispatchDeps
): Promise<unknown> {
    if (op === 'init') {
        return executeInit(bag as InitBag, deps);
    }
    if (op === 'loadApp') {
        return executeLoadApp(bag as LoadAppBag, deps);
    }
    if (op === 'changeFilter') {
        return executeChangeFilter(bag as ChangeFilterBag, deps);
    }
    if (op === 'selectCategory') {
        return executeSelectCategory(bag as SelectCategoryBag, deps);
    }
    if (op === 'newTodoChanged') {
        return executeNewTodoChanged(bag as NewTodoChangedBag, deps);
    }
    if (op === 'newTodoDueDateChanged') {
        return executeNewTodoDueDateChanged(bag as NewTodoDueDateChangedBag, deps);
    }
    if (op === 'newTodoKeyPressed') {
        return executeNewTodoKeyPressed(bag as NewTodoKeyPressedBag, deps);
    }
    if (op === 'createTodo') {
        return executeCreateTodo(bag as CreateTodoBag, deps);
    }
    if (op === 'submitCreateTodo') {
        return executeSubmitCreateTodo(bag as SubmitCreateTodoBag, deps);
    }
    if (op === 'reloadTodos') {
        return executeReloadTodos(bag as ReloadTodosBag, deps);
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
    if (op === 'editedTodoDueDateChanged') {
        return executeEditedTodoDueDateChanged(bag as EditedTodoDueDateChangedBag, deps);
    }
    if (op === 'editedTodoKeyPressed') {
        return executeEditedTodoKeyPressed(bag as EditedTodoKeyPressedBag, deps);
    }
    if (op === 'updateTodo') {
        return executeUpdateTodo(bag as UpdateTodoBag, deps);
    }
    if (op === 'submitUpdateTodo') {
        return executeSubmitUpdateTodo(bag as SubmitUpdateTodoBag, deps);
    }
    if (op === 'deleteTodo') {
        return executeDeleteTodo(bag as DeleteTodoBag, deps);
    }
    if (op === 'clearDone') {
        return executeClearDone(bag as ClearDoneBag, deps);
    }
    if (op === 'newCategoryChanged') {
        return executeNewCategoryChanged(bag as NewCategoryChangedBag, deps);
    }
    if (op === 'newCategoryKeyPressed') {
        return executeNewCategoryKeyPressed(bag as NewCategoryKeyPressedBag, deps);
    }
    if (op === 'createCategory') {
        return executeCreateCategory(bag as CreateCategoryBag, deps);
    }
    if (op === 'submitCreateCategory') {
        return executeSubmitCreateCategory(bag as SubmitCreateCategoryBag, deps);
    }
    if (op === 'editCategory') {
        return executeEditCategory(bag as EditCategoryBag, deps);
    }
    if (op === 'editedCategoryChanged') {
        return executeEditedCategoryChanged(bag as EditedCategoryChangedBag, deps);
    }
    if (op === 'editedCategoryKeyPressed') {
        return executeEditedCategoryKeyPressed(bag as EditedCategoryKeyPressedBag, deps);
    }
    if (op === 'renameCategory') {
        return executeRenameCategory(bag as RenameCategoryBag, deps);
    }
    if (op === 'submitRenameCategory') {
        return executeSubmitRenameCategory(bag as SubmitRenameCategoryBag, deps);
    }
    if (op === 'removeCategory') {
        return executeRemoveCategory(bag as RemoveCategoryBag, deps);
    }
    throw new Error(`No dispatch handler for '${op}'`);
}
