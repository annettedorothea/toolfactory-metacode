import type { CategoriesApi } from '../categories/categoriesApi.js';
import type { TodosApi } from '../todos/todosApi.js';
import { init, type InitCallOptions } from './commands/init.js';
import { loadApp, type LoadAppCallOptions } from './commands/loadApp.js';
import { changeFilter, type ChangeFilterCallOptions } from './commands/changeFilter.js';
import { selectCategory, type SelectCategoryCallOptions } from './commands/selectCategory.js';
import { routeView, type RouteViewCallOptions } from './queries/routeView.js';
import type { CommonsDispatchDeps } from './dispatch.js';

export type CommonsApi = {
    init(params: { categoryName: string; filter: string }, options?: InitCallOptions): Promise<void>
    loadApp(params: { categoryName: string; filter: string }, options?: LoadAppCallOptions): Promise<void>
    changeFilter(params: { filter: string }, options?: ChangeFilterCallOptions): Promise<void>
    selectCategory(params: { categoryId: string; categoryName: string }, options?: SelectCategoryCallOptions): Promise<void>
    routeView(params: Record<string, never>, options?: RouteViewCallOptions): Promise<{ categoryId: string; categoryName: string; filter: string; loading: boolean }>
};

export type CommonsModules = {
    commons: CommonsApi
    categories: CategoriesApi
    todos: TodosApi
};

export function createCommonsApi(deps: CommonsDispatchDeps): CommonsApi {
    return {
        init: (params, options) => init(params.categoryName, params.filter, deps, options),
        loadApp: (params, options) => loadApp(params.categoryName, params.filter, deps, options),
        changeFilter: (params, options) => changeFilter(params.filter, deps, options),
        selectCategory: (params, options) => selectCategory(params.categoryId, params.categoryName, deps, options),
        routeView: (_params, options) => routeView(deps, options),
    };
}
