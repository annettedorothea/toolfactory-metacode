import type { CommonsApi } from '../commons/commonsApi.js';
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
import { todoView, type TodoViewCallOptions } from './queries/todoView.js';
import type { TodosDispatchDeps } from './dispatch.js';
import type { TodoItem } from './todosTypes.js';

export type TodosApi = {
    reloadTodos(params: Record<string, never>, options?: ReloadTodosCallOptions): Promise<void>
    loadUserNames(params: Record<string, never>, options?: LoadUserNamesCallOptions): Promise<void>
    newTodoChanged(params: { value: string }, options?: NewTodoChangedCallOptions): Promise<void>
    newTodoDueDateChanged(params: { value: string }, options?: NewTodoDueDateChangedCallOptions): Promise<void>
    newTodoAssigneeChanged(params: { value: string }, options?: NewTodoAssigneeChangedCallOptions): Promise<void>
    newTodoKeyPressed(params: { keyCode: number }, options?: NewTodoKeyPressedCallOptions): Promise<void>
    createTodo(params: Record<string, never>, options?: CreateTodoCallOptions): Promise<void>
    submitCreateTodo(params: Record<string, never>, options?: SubmitCreateTodoCallOptions): Promise<void>
    toggleTodo(params: { todoId: string }, options?: ToggleTodoCallOptions): Promise<void>
    toggleAll(params: Record<string, never>, options?: ToggleAllCallOptions): Promise<void>
    editTodo(params: { todoId: string }, options?: EditTodoCallOptions): Promise<void>
    editedTodoChanged(params: { description: string }, options?: EditedTodoChangedCallOptions): Promise<void>
    editedTodoDueDateChanged(params: { dueDate: string }, options?: EditedTodoDueDateChangedCallOptions): Promise<void>
    editedTodoKeyPressed(params: { keyCode: number }, options?: EditedTodoKeyPressedCallOptions): Promise<void>
    updateTodo(params: Record<string, never>, options?: UpdateTodoCallOptions): Promise<void>
    submitUpdateTodo(params: Record<string, never>, options?: SubmitUpdateTodoCallOptions): Promise<void>
    deleteTodo(params: { todoId: string }, options?: DeleteTodoCallOptions): Promise<void>
    clearDone(params: Record<string, never>, options?: ClearDoneCallOptions): Promise<void>
    todoView(params: Record<string, never>, options?: TodoViewCallOptions): Promise<{ categoryId: string; categoryName: string; filter: string; draft: string; draftDueDate: string; draftAssignee: string; editingId: string; editedDescription: string; editedDueDate: string; todos: TodoItem[]; visibleTodos: TodoItem[]; userNames: string[]; itemsLeftLabel: string; allDone: boolean; loading: boolean; loggedIn: boolean; canCreateOwn: boolean; canAssignOthers: boolean }>
};

export type TodosModules = {
    todos: TodosApi
    commons: CommonsApi
};

export function createTodosApi(deps: TodosDispatchDeps): TodosApi {
    return {
        reloadTodos: (_params, options) => reloadTodos(deps, options),
        loadUserNames: (_params, options) => loadUserNames(deps, options),
        newTodoChanged: (params, options) => newTodoChanged(params.value, deps, options),
        newTodoDueDateChanged: (params, options) => newTodoDueDateChanged(params.value, deps, options),
        newTodoAssigneeChanged: (params, options) => newTodoAssigneeChanged(params.value, deps, options),
        newTodoKeyPressed: (params, options) => newTodoKeyPressed(params.keyCode, deps, options),
        createTodo: (_params, options) => createTodo(deps, options),
        submitCreateTodo: (_params, options) => submitCreateTodo(deps, options),
        toggleTodo: (params, options) => toggleTodo(params.todoId, deps, options),
        toggleAll: (_params, options) => toggleAll(deps, options),
        editTodo: (params, options) => editTodo(params.todoId, deps, options),
        editedTodoChanged: (params, options) => editedTodoChanged(params.description, deps, options),
        editedTodoDueDateChanged: (params, options) => editedTodoDueDateChanged(params.dueDate, deps, options),
        editedTodoKeyPressed: (params, options) => editedTodoKeyPressed(params.keyCode, deps, options),
        updateTodo: (_params, options) => updateTodo(deps, options),
        submitUpdateTodo: (_params, options) => submitUpdateTodo(deps, options),
        deleteTodo: (params, options) => deleteTodo(params.todoId, deps, options),
        clearDone: (_params, options) => clearDone(deps, options),
        todoView: (_params, options) => todoView(deps, options),
    };
}
