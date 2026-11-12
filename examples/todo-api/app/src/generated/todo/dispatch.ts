import type { Journal } from '../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../utils/runtime.js';
import type { Spawn } from '../utils/spawn.js';
import type { Transaction } from '../utils/transaction.js';
import type { TodoModules } from './todoApi.js';
import type { TodoLookups } from './todoLookups.js';
import type { TodoGateways } from './todoGateways.js';
import type { TodoEffects } from './todoEffects.js';
import { executeCreateCategory } from './commands/createCategory.js';
import type { CreateCategoryBag } from './todoTypes.js';
import { executeUpdateCategory } from './commands/updateCategory.js';
import type { UpdateCategoryBag } from './todoTypes.js';
import { executeDeleteCategory } from './commands/deleteCategory.js';
import type { DeleteCategoryBag } from './todoTypes.js';
import { executeNotifyTodoCreated } from './commands/notifyTodoCreated.js';
import type { NotifyTodoCreatedBag } from './todoTypes.js';
import { executeCreateTodo } from './commands/createTodo.js';
import type { CreateTodoBag } from './todoTypes.js';
import { executeToggleTodo } from './commands/toggleTodo.js';
import type { ToggleTodoBag } from './todoTypes.js';
import { executeToggleAll } from './commands/toggleAll.js';
import type { ToggleAllBag } from './todoTypes.js';
import { executeUpdateTodo } from './commands/updateTodo.js';
import type { UpdateTodoBag } from './todoTypes.js';
import { executeDeleteTodo } from './commands/deleteTodo.js';
import type { DeleteTodoBag } from './todoTypes.js';
import { executeClearDone } from './commands/clearDone.js';
import type { ClearDoneBag } from './todoTypes.js';
import { executeGetAllTodos } from './queries/getAllTodos.js';
import type { GetAllTodosBag } from './todoTypes.js';
import { executeGetAllCategories } from './queries/getAllCategories.js';
import type { GetAllCategoriesBag } from './todoTypes.js';
import { executeGetUserNames } from './queries/getUserNames.js';
import type { GetUserNamesBag } from './todoTypes.js';

export type TodoDispatchDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoModules
};

export async function dispatch(
    op: string,
    bag: unknown,
    deps: TodoDispatchDeps
): Promise<unknown> {
    if (op === 'createCategory') {
        return executeCreateCategory(bag as CreateCategoryBag, deps);
    }
    if (op === 'updateCategory') {
        return executeUpdateCategory(bag as UpdateCategoryBag, deps);
    }
    if (op === 'deleteCategory') {
        return executeDeleteCategory(bag as DeleteCategoryBag, deps);
    }
    if (op === 'notifyTodoCreated') {
        return executeNotifyTodoCreated(bag as NotifyTodoCreatedBag, deps);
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
    if (op === 'updateTodo') {
        return executeUpdateTodo(bag as UpdateTodoBag, deps);
    }
    if (op === 'deleteTodo') {
        return executeDeleteTodo(bag as DeleteTodoBag, deps);
    }
    if (op === 'clearDone') {
        return executeClearDone(bag as ClearDoneBag, deps);
    }
    if (op === 'getAllTodos') {
        return executeGetAllTodos(bag as GetAllTodosBag, deps);
    }
    if (op === 'getAllCategories') {
        return executeGetAllCategories(bag as GetAllCategoriesBag, deps);
    }
    if (op === 'getUserNames') {
        return executeGetUserNames(bag as GetUserNamesBag, deps);
    }
    throw new Error(`No dispatch handler for '${op}'`);
}
