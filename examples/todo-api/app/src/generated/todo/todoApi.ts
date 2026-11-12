import type { LoggingApi } from '../logging/loggingApi.js';
import { createCategory, type CreateCategoryCallOptions } from './commands/createCategory.js';
import { updateCategory, type UpdateCategoryCallOptions } from './commands/updateCategory.js';
import { deleteCategory, type DeleteCategoryCallOptions } from './commands/deleteCategory.js';
import { notifyTodoCreated, type NotifyTodoCreatedCallOptions } from './commands/notifyTodoCreated.js';
import { createTodo, type CreateTodoCallOptions } from './commands/createTodo.js';
import { toggleTodo, type ToggleTodoCallOptions } from './commands/toggleTodo.js';
import { toggleAll, type ToggleAllCallOptions } from './commands/toggleAll.js';
import { updateTodo, type UpdateTodoCallOptions } from './commands/updateTodo.js';
import { deleteTodo, type DeleteTodoCallOptions } from './commands/deleteTodo.js';
import { clearDone, type ClearDoneCallOptions } from './commands/clearDone.js';
import { getAllTodos, type GetAllTodosCallOptions } from './queries/getAllTodos.js';
import { getAllCategories, type GetAllCategoriesCallOptions } from './queries/getAllCategories.js';
import { getUserNames, type GetUserNamesCallOptions } from './queries/getUserNames.js';
import type { TodoDispatchDeps } from './dispatch.js';
import type { Category, Todo, TodoItem } from './todoTypes.js';

export type TodoApi = {
    createCategory(params: { name: string }, options?: CreateCategoryCallOptions): Promise<{ category: Category }>
    updateCategory(params: { categoryId: string; name: string }, options?: UpdateCategoryCallOptions): Promise<{ category: Category }>
    deleteCategory(params: { categoryId: string }, options?: DeleteCategoryCallOptions): Promise<void>
    notifyTodoCreated(params: { description: string }, options?: NotifyTodoCreatedCallOptions): Promise<void>
    createTodo(params: { description: string; categoryId: string; dueDate?: string; assignee?: string }, options?: CreateTodoCallOptions): Promise<{ todo: Todo }>
    toggleTodo(params: { todoId: string }, options?: ToggleTodoCallOptions): Promise<{ todo: Todo }>
    toggleAll(params: { categoryId: string }, options?: ToggleAllCallOptions): Promise<void>
    updateTodo(params: { todoId: string; description: string; dueDate?: string }, options?: UpdateTodoCallOptions): Promise<void>
    deleteTodo(params: { todoId: string }, options?: DeleteTodoCallOptions): Promise<void>
    clearDone(params: { categoryId: string }, options?: ClearDoneCallOptions): Promise<void>
    getAllTodos(params: { categoryId: string }, options?: GetAllTodosCallOptions): Promise<{ todoList: TodoItem[] }>
    getAllCategories(params: Record<string, never>, options?: GetAllCategoriesCallOptions): Promise<{ categories: Category[] }>
    getUserNames(params: Record<string, never>, options?: GetUserNamesCallOptions): Promise<{ names: string[] }>
};

export type TodoModules = {
    todo: TodoApi
    logging: LoggingApi
};

export function createTodoApi(deps: TodoDispatchDeps): TodoApi {
    return {
        createCategory: (params, options) => createCategory(params.name, deps, options),
        updateCategory: (params, options) => updateCategory(params.categoryId, params.name, deps, options),
        deleteCategory: (params, options) => deleteCategory(params.categoryId, deps, options),
        notifyTodoCreated: (params, options) => notifyTodoCreated(params.description, deps, options),
        createTodo: (params, options) => createTodo(params.description, params.categoryId, params.dueDate, params.assignee, deps, options),
        toggleTodo: (params, options) => toggleTodo(params.todoId, deps, options),
        toggleAll: (params, options) => toggleAll(params.categoryId, deps, options),
        updateTodo: (params, options) => updateTodo(params.todoId, params.description, params.dueDate, deps, options),
        deleteTodo: (params, options) => deleteTodo(params.todoId, deps, options),
        clearDone: (params, options) => clearDone(params.categoryId, deps, options),
        getAllTodos: (params, options) => getAllTodos(params.categoryId, deps, options),
        getAllCategories: (_params, options) => getAllCategories(deps, options),
        getUserNames: (_params, options) => getUserNames(deps, options),
    };
}
