import type { TodosApi } from '../todos/todosApi.js';
import { loadForRoute, type LoadForRouteCallOptions } from './commands/loadForRoute.js';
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
import type { CategoriesDispatchDeps } from './dispatch.js';

export type CategoriesApi = {
    loadForRoute(params: { categoryName: string; filter: string }, options?: LoadForRouteCallOptions): Promise<void>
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

export type CategoriesModules = {
    categories: CategoriesApi
    todos: TodosApi
};

export function createCategoriesApi(deps: CategoriesDispatchDeps): CategoriesApi {
    return {
        loadForRoute: (params, options) => loadForRoute(params.categoryName, params.filter, deps, options),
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
