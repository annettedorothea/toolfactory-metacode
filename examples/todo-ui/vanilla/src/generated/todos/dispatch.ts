import type { Journal } from '../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../utils/runtime.js';
import type { Spawn } from '../utils/spawn.js';
import type { Transaction } from '../utils/transaction.js';
import type { TodosModules } from './todosApi.js';
import type { TodosLookups } from './todosLookups.js';
import type { TodosGateways } from './todosGateways.js';
import type { TodosEffects } from './todosEffects.js';
import { executeReloadTodos } from './commands/reloadTodos.js';
import type { ReloadTodosBag } from './todosTypes.js';
import { executeLoadUserNames } from './commands/loadUserNames.js';
import type { LoadUserNamesBag } from './todosTypes.js';
import { executeNewTodoChanged } from './commands/newTodoChanged.js';
import type { NewTodoChangedBag } from './todosTypes.js';
import { executeNewTodoDueDateChanged } from './commands/newTodoDueDateChanged.js';
import type { NewTodoDueDateChangedBag } from './todosTypes.js';
import { executeNewTodoAssigneeChanged } from './commands/newTodoAssigneeChanged.js';
import type { NewTodoAssigneeChangedBag } from './todosTypes.js';
import { executeNewTodoKeyPressed } from './commands/newTodoKeyPressed.js';
import type { NewTodoKeyPressedBag } from './todosTypes.js';
import { executeCreateTodo } from './commands/createTodo.js';
import type { CreateTodoBag } from './todosTypes.js';
import { executeSubmitCreateTodo } from './commands/submitCreateTodo.js';
import type { SubmitCreateTodoBag } from './todosTypes.js';
import { executeToggleTodo } from './commands/toggleTodo.js';
import type { ToggleTodoBag } from './todosTypes.js';
import { executeToggleAll } from './commands/toggleAll.js';
import type { ToggleAllBag } from './todosTypes.js';
import { executeEditTodo } from './commands/editTodo.js';
import type { EditTodoBag } from './todosTypes.js';
import { executeEditedTodoChanged } from './commands/editedTodoChanged.js';
import type { EditedTodoChangedBag } from './todosTypes.js';
import { executeEditedTodoDueDateChanged } from './commands/editedTodoDueDateChanged.js';
import type { EditedTodoDueDateChangedBag } from './todosTypes.js';
import { executeEditedTodoKeyPressed } from './commands/editedTodoKeyPressed.js';
import type { EditedTodoKeyPressedBag } from './todosTypes.js';
import { executeUpdateTodo } from './commands/updateTodo.js';
import type { UpdateTodoBag } from './todosTypes.js';
import { executeSubmitUpdateTodo } from './commands/submitUpdateTodo.js';
import type { SubmitUpdateTodoBag } from './todosTypes.js';
import { executeDeleteTodo } from './commands/deleteTodo.js';
import type { DeleteTodoBag } from './todosTypes.js';
import { executeClearDone } from './commands/clearDone.js';
import type { ClearDoneBag } from './todosTypes.js';
import { executeTodoView } from './queries/todoView.js';
import type { TodoViewBag } from './todosTypes.js';

export type TodosDispatchDeps = Runtime & DevExecuteFlag & {
    lookups: TodosLookups
    effects: TodosEffects
    gateways: TodosGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodosModules
};

export async function dispatch(
    op: string,
    bag: unknown,
    deps: TodosDispatchDeps
): Promise<unknown> {
    if (op === 'reloadTodos') {
        return executeReloadTodos(bag as ReloadTodosBag, deps);
    }
    if (op === 'loadUserNames') {
        return executeLoadUserNames(bag as LoadUserNamesBag, deps);
    }
    if (op === 'newTodoChanged') {
        return executeNewTodoChanged(bag as NewTodoChangedBag, deps);
    }
    if (op === 'newTodoDueDateChanged') {
        return executeNewTodoDueDateChanged(bag as NewTodoDueDateChangedBag, deps);
    }
    if (op === 'newTodoAssigneeChanged') {
        return executeNewTodoAssigneeChanged(bag as NewTodoAssigneeChangedBag, deps);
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
    if (op === 'todoView') {
        return executeTodoView(bag as TodoViewBag, deps);
    }
    throw new Error(`No dispatch handler for '${op}'`);
}
