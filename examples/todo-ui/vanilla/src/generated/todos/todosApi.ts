import { reloadTodos, type ReloadTodosCallOptions } from './commands/reloadTodos.js';
import { loadUserNames, type LoadUserNamesCallOptions } from './commands/loadUserNames.js';
import { newTodoChanged, type NewTodoChangedCallOptions } from './commands/newTodoChanged.js';
import { newTodoDueDateChanged, type NewTodoDueDateChangedCallOptions } from './commands/newTodoDueDateChanged.js';
import { newTodoAssigneeChanged, type NewTodoAssigneeChangedCallOptions } from './commands/newTodoAssigneeChanged.js';
import { newTodoKeyPressed, type NewTodoKeyPressedCallOptions } from './commands/newTodoKeyPressed.js';
import { createTodo, type CreateTodoCallOptions } from './commands/createTodo.js';
import { submitCreateTodo, type SubmitCreateTodoCallOptions } from './commands/submitCreateTodo.js';
import { toggleTodo, type ToggleTodoCallOptions } from './commands/toggleTodo.js';
import { toggleAll, type ToggleAllCallOptions } from './commands/toggleAll.js';
import { editTodo, type EditTodoCallOptions } from './commands/editTodo.js';
import { editedTodoChanged, type EditedTodoChangedCallOptions } from './commands/editedTodoChanged.js';
import { editedTodoDueDateChanged, type EditedTodoDueDateChangedCallOptions } from './commands/editedTodoDueDateChanged.js';
import { editedTodoKeyPressed, type EditedTodoKeyPressedCallOptions } from './commands/editedTodoKeyPressed.js';
import { updateTodo, type UpdateTodoCallOptions } from './commands/updateTodo.js';
import { submitUpdateTodo, type SubmitUpdateTodoCallOptions } from './commands/submitUpdateTodo.js';
import { deleteTodo, type DeleteTodoCallOptions } from './commands/deleteTodo.js';
import { clearDone, type ClearDoneCallOptions } from './commands/clearDone.js';
import type { TodosDispatchDeps } from './dispatch.js';

export type TodosApi = {
    reloadTodos(params: { categoryId: string; categoryName: string; filter: string }, options?: ReloadTodosCallOptions): Promise<void>
    loadUserNames(params: Record<string, never>, options?: LoadUserNamesCallOptions): Promise<void>
    newTodoChanged(params: { value: string }, options?: NewTodoChangedCallOptions): Promise<void>
    newTodoDueDateChanged(params: { value: string }, options?: NewTodoDueDateChangedCallOptions): Promise<void>
    newTodoAssigneeChanged(params: { value: string }, options?: NewTodoAssigneeChangedCallOptions): Promise<void>
    newTodoKeyPressed(params: { keyCode: number; description: string; dueDate: string; assignee: string; categoryId: string; categoryName: string; filter: string }, options?: NewTodoKeyPressedCallOptions): Promise<void>
    createTodo(params: { description: string; dueDate: string; assignee: string; categoryId: string; categoryName: string; filter: string }, options?: CreateTodoCallOptions): Promise<void>
    submitCreateTodo(params: { description: string; dueDate: string; assignee: string; categoryId: string; categoryName: string; filter: string }, options?: SubmitCreateTodoCallOptions): Promise<void>
    toggleTodo(params: { todoId: string; categoryId: string; categoryName: string; filter: string }, options?: ToggleTodoCallOptions): Promise<void>
    toggleAll(params: { categoryId: string; categoryName: string; filter: string }, options?: ToggleAllCallOptions): Promise<void>
    editTodo(params: { todoId: string; description: string; dueDate: string }, options?: EditTodoCallOptions): Promise<void>
    editedTodoChanged(params: { description: string }, options?: EditedTodoChangedCallOptions): Promise<void>
    editedTodoDueDateChanged(params: { dueDate: string }, options?: EditedTodoDueDateChangedCallOptions): Promise<void>
    editedTodoKeyPressed(params: { keyCode: number; todoId: string; description: string; dueDate: string; categoryId: string; categoryName: string; filter: string }, options?: EditedTodoKeyPressedCallOptions): Promise<void>
    updateTodo(params: { todoId: string; description: string; dueDate: string; categoryId: string; categoryName: string; filter: string }, options?: UpdateTodoCallOptions): Promise<void>
    submitUpdateTodo(params: { todoId: string; description: string; dueDate: string; categoryId: string; categoryName: string; filter: string }, options?: SubmitUpdateTodoCallOptions): Promise<void>
    deleteTodo(params: { todoId: string; categoryId: string; categoryName: string; filter: string }, options?: DeleteTodoCallOptions): Promise<void>
    clearDone(params: { categoryId: string; categoryName: string; filter: string }, options?: ClearDoneCallOptions): Promise<void>
};

export type TodosModules = {
    todos: TodosApi
};

export function createTodosApi(deps: TodosDispatchDeps): TodosApi {
    return {
        reloadTodos: (params, options) => reloadTodos(params.categoryId, params.categoryName, params.filter, deps, options),
        loadUserNames: (_params, options) => loadUserNames(deps, options),
        newTodoChanged: (params, options) => newTodoChanged(params.value, deps, options),
        newTodoDueDateChanged: (params, options) => newTodoDueDateChanged(params.value, deps, options),
        newTodoAssigneeChanged: (params, options) => newTodoAssigneeChanged(params.value, deps, options),
        newTodoKeyPressed: (params, options) => newTodoKeyPressed(params.keyCode, params.description, params.dueDate, params.assignee, params.categoryId, params.categoryName, params.filter, deps, options),
        createTodo: (params, options) => createTodo(params.description, params.dueDate, params.assignee, params.categoryId, params.categoryName, params.filter, deps, options),
        submitCreateTodo: (params, options) => submitCreateTodo(params.description, params.dueDate, params.assignee, params.categoryId, params.categoryName, params.filter, deps, options),
        toggleTodo: (params, options) => toggleTodo(params.todoId, params.categoryId, params.categoryName, params.filter, deps, options),
        toggleAll: (params, options) => toggleAll(params.categoryId, params.categoryName, params.filter, deps, options),
        editTodo: (params, options) => editTodo(params.todoId, params.description, params.dueDate, deps, options),
        editedTodoChanged: (params, options) => editedTodoChanged(params.description, deps, options),
        editedTodoDueDateChanged: (params, options) => editedTodoDueDateChanged(params.dueDate, deps, options),
        editedTodoKeyPressed: (params, options) => editedTodoKeyPressed(params.keyCode, params.todoId, params.description, params.dueDate, params.categoryId, params.categoryName, params.filter, deps, options),
        updateTodo: (params, options) => updateTodo(params.todoId, params.description, params.dueDate, params.categoryId, params.categoryName, params.filter, deps, options),
        submitUpdateTodo: (params, options) => submitUpdateTodo(params.todoId, params.description, params.dueDate, params.categoryId, params.categoryName, params.filter, deps, options),
        deleteTodo: (params, options) => deleteTodo(params.todoId, params.categoryId, params.categoryName, params.filter, deps, options),
        clearDone: (params, options) => clearDone(params.categoryId, params.categoryName, params.filter, deps, options),
    };
}
