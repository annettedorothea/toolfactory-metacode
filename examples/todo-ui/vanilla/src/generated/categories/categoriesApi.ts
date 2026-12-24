import type { TodosApi } from '../todos/todosApi.js';
import type { CommonsApi } from '../commons/commonsApi.js';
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
import { categoryView, type CategoryViewCallOptions } from './queries/categoryView.js';
import type { CategoriesDispatchDeps } from './dispatch.js';
import type { Category } from './categoriesTypes.js';

export type CategoriesApi = {
    loadForRoute(params: { categoryName: string; filter: string }, options?: LoadForRouteCallOptions): Promise<void>
    newCategoryChanged(params: { value: string }, options?: NewCategoryChangedCallOptions): Promise<void>
    newCategoryKeyPressed(params: { keyCode: number }, options?: NewCategoryKeyPressedCallOptions): Promise<void>
    createCategory(params: Record<string, never>, options?: CreateCategoryCallOptions): Promise<void>
    submitCreateCategory(params: Record<string, never>, options?: SubmitCreateCategoryCallOptions): Promise<void>
    editCategory(params: { categoryId: string }, options?: EditCategoryCallOptions): Promise<void>
    editedCategoryChanged(params: { name: string }, options?: EditedCategoryChangedCallOptions): Promise<void>
    editedCategoryKeyPressed(params: { keyCode: number }, options?: EditedCategoryKeyPressedCallOptions): Promise<void>
    renameCategory(params: Record<string, never>, options?: RenameCategoryCallOptions): Promise<void>
    submitRenameCategory(params: Record<string, never>, options?: SubmitRenameCategoryCallOptions): Promise<void>
    removeCategory(params: { targetCategoryId: string }, options?: RemoveCategoryCallOptions): Promise<void>
    categoryView(params: Record<string, never>, options?: CategoryViewCallOptions): Promise<{ categoryId: string; categories: Category[]; categoryDraft: string; editingCategoryId: string; editedCategoryName: string; canManageCategories: boolean }>
};

export type CategoriesModules = {
    categories: CategoriesApi
    todos: TodosApi
    commons: CommonsApi
};

export function createCategoriesApi(deps: CategoriesDispatchDeps): CategoriesApi {
    return {
        loadForRoute: (params, options) => loadForRoute(params.categoryName, params.filter, deps, options),
        newCategoryChanged: (params, options) => newCategoryChanged(params.value, deps, options),
        newCategoryKeyPressed: (params, options) => newCategoryKeyPressed(params.keyCode, deps, options),
        createCategory: (_params, options) => createCategory(deps, options),
        submitCreateCategory: (_params, options) => submitCreateCategory(deps, options),
        editCategory: (params, options) => editCategory(params.categoryId, deps, options),
        editedCategoryChanged: (params, options) => editedCategoryChanged(params.name, deps, options),
        editedCategoryKeyPressed: (params, options) => editedCategoryKeyPressed(params.keyCode, deps, options),
        renameCategory: (_params, options) => renameCategory(deps, options),
        submitRenameCategory: (_params, options) => submitRenameCategory(deps, options),
        removeCategory: (params, options) => removeCategory(params.targetCategoryId, deps, options),
        categoryView: (_params, options) => categoryView(deps, options),
    };
}
