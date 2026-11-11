import { init, type InitCallOptions } from './commands/init.js';
import { loadApp, type LoadAppCallOptions } from './commands/loadApp.js';
import { changeFilter, type ChangeFilterCallOptions } from './commands/changeFilter.js';
import { selectCategory, type SelectCategoryCallOptions } from './commands/selectCategory.js';
import { newTodoChanged, type NewTodoChangedCallOptions } from './commands/newTodoChanged.js';
import { newTodoDueDateChanged, type NewTodoDueDateChangedCallOptions } from './commands/newTodoDueDateChanged.js';
import { newTodoKeyPressed, type NewTodoKeyPressedCallOptions } from './commands/newTodoKeyPressed.js';
import { createTodo, type CreateTodoCallOptions } from './commands/createTodo.js';
import { submitCreateTodo, type SubmitCreateTodoCallOptions } from './commands/submitCreateTodo.js';
import { reloadTodos, type ReloadTodosCallOptions } from './commands/reloadTodos.js';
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
import { newCategoryChanged, type NewCategoryChangedCallOptions } from './commands/newCategoryChanged.js';
import { newCategoryKeyPressed, type NewCategoryKeyPressedCallOptions } from './commands/newCategoryKeyPressed.js';
import { createCategory, type CreateCategoryCallOptions } from './commands/createCategory.js';
import { submitCreateCategory, type SubmitCreateCategoryCallOptions } from './commands/submitCreateCategory.js';
import { editCategory, type EditCategoryCallOptions } from './commands/editCategory.js';
import { editedCategoryChanged, type EditedCategoryChangedCallOptions } from './commands/editedCategoryChanged.js';
import { editedCategoryKeyPressed, type EditedCategoryKeyPressedCallOptions } from './commands/editedCategoryKeyPressed.js';
import { renameCategory, type RenameCategoryCallOptions } from './commands/renameCategory.js';
import { submitRenameCategory, type SubmitRenameCategoryCallOptions } from './commands/submitRenameCategory.js';
import { removeCategory, type RemoveCategoryCallOptions } from './commands/removeCategory.js';
import type { TodoClientDispatchDeps } from './dispatch.js';

export type TodoClientApi = {
    init(params: { categoryName: string; filter: string }, options?: InitCallOptions): Promise<void>
    loadApp(params: { categoryName: string; filter: string }, options?: LoadAppCallOptions): Promise<void>
    changeFilter(params: { categoryId: string; categoryName: string; filter: string }, options?: ChangeFilterCallOptions): Promise<void>
    selectCategory(params: { categoryId: string; categoryName: string; filter: string }, options?: SelectCategoryCallOptions): Promise<void>
    newTodoChanged(params: { value: string }, options?: NewTodoChangedCallOptions): Promise<void>
    newTodoDueDateChanged(params: { value: string }, options?: NewTodoDueDateChangedCallOptions): Promise<void>
    newTodoKeyPressed(params: { keyCode: number; description: string; dueDate: string; categoryId: string; categoryName: string; filter: string }, options?: NewTodoKeyPressedCallOptions): Promise<void>
    createTodo(params: { description: string; dueDate: string; categoryId: string; categoryName: string; filter: string }, options?: CreateTodoCallOptions): Promise<void>
    submitCreateTodo(params: { description: string; dueDate: string; categoryId: string; categoryName: string; filter: string }, options?: SubmitCreateTodoCallOptions): Promise<void>
    reloadTodos(params: { categoryId: string; categoryName: string; filter: string }, options?: ReloadTodosCallOptions): Promise<void>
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
    newCategoryChanged(params: { value: string }, options?: NewCategoryChangedCallOptions): Promise<void>
    newCategoryKeyPressed(params: { keyCode: number; name: string; filter: string }, options?: NewCategoryKeyPressedCallOptions): Promise<void>
    createCategory(params: { name: string; filter: string }, options?: CreateCategoryCallOptions): Promise<void>
    submitCreateCategory(params: { name: string; filter: string }, options?: SubmitCreateCategoryCallOptions): Promise<void>
    editCategory(params: { categoryId: string; name: string }, options?: EditCategoryCallOptions): Promise<void>
    editedCategoryChanged(params: { name: string }, options?: EditedCategoryChangedCallOptions): Promise<void>
    editedCategoryKeyPressed(params: { keyCode: number; targetCategoryId: string; name: string; activeCategoryId: string; filter: string }, options?: EditedCategoryKeyPressedCallOptions): Promise<void>
    renameCategory(params: { targetCategoryId: string; name: string; activeCategoryId: string; filter: string }, options?: RenameCategoryCallOptions): Promise<void>
    submitRenameCategory(params: { targetCategoryId: string; name: string; activeCategoryId: string; filter: string }, options?: SubmitRenameCategoryCallOptions): Promise<void>
    removeCategory(params: { targetCategoryId: string; activeCategoryId: string; filter: string }, options?: RemoveCategoryCallOptions): Promise<void>
};

export type TodoClientModules = {
    todoClient: TodoClientApi
};

export function createTodoClientApi(deps: TodoClientDispatchDeps): TodoClientApi {
    return {
        init: (params, options) => init(params.categoryName, params.filter, deps, options),
        loadApp: (params, options) => loadApp(params.categoryName, params.filter, deps, options),
        changeFilter: (params, options) => changeFilter(params.categoryId, params.categoryName, params.filter, deps, options),
        selectCategory: (params, options) => selectCategory(params.categoryId, params.categoryName, params.filter, deps, options),
        newTodoChanged: (params, options) => newTodoChanged(params.value, deps, options),
        newTodoDueDateChanged: (params, options) => newTodoDueDateChanged(params.value, deps, options),
        newTodoKeyPressed: (params, options) => newTodoKeyPressed(params.keyCode, params.description, params.dueDate, params.categoryId, params.categoryName, params.filter, deps, options),
        createTodo: (params, options) => createTodo(params.description, params.dueDate, params.categoryId, params.categoryName, params.filter, deps, options),
        submitCreateTodo: (params, options) => submitCreateTodo(params.description, params.dueDate, params.categoryId, params.categoryName, params.filter, deps, options),
        reloadTodos: (params, options) => reloadTodos(params.categoryId, params.categoryName, params.filter, deps, options),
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
        newCategoryChanged: (params, options) => newCategoryChanged(params.value, deps, options),
        newCategoryKeyPressed: (params, options) => newCategoryKeyPressed(params.keyCode, params.name, params.filter, deps, options),
        createCategory: (params, options) => createCategory(params.name, params.filter, deps, options),
        submitCreateCategory: (params, options) => submitCreateCategory(params.name, params.filter, deps, options),
        editCategory: (params, options) => editCategory(params.categoryId, params.name, deps, options),
        editedCategoryChanged: (params, options) => editedCategoryChanged(params.name, deps, options),
        editedCategoryKeyPressed: (params, options) => editedCategoryKeyPressed(params.keyCode, params.targetCategoryId, params.name, params.activeCategoryId, params.filter, deps, options),
        renameCategory: (params, options) => renameCategory(params.targetCategoryId, params.name, params.activeCategoryId, params.filter, deps, options),
        submitRenameCategory: (params, options) => submitRenameCategory(params.targetCategoryId, params.name, params.activeCategoryId, params.filter, deps, options),
        removeCategory: (params, options) => removeCategory(params.targetCategoryId, params.activeCategoryId, params.filter, deps, options),
    };
}
