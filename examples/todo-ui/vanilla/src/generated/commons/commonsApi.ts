import type { CategoriesApi } from '../categories/categoriesApi.js';
import type { TodosApi } from '../todos/todosApi.js';
import { init, type InitCallOptions } from './commands/init.js';
import { loadApp, type LoadAppCallOptions } from './commands/loadApp.js';
import { changeFilter, type ChangeFilterCallOptions } from './commands/changeFilter.js';
import { selectCategory, type SelectCategoryCallOptions } from './commands/selectCategory.js';
import { startLogin, type StartLoginCallOptions } from './commands/startLogin.js';
import { completeLogin, type CompleteLoginCallOptions } from './commands/completeLogin.js';
import { logout, type LogoutCallOptions } from './commands/logout.js';
import { showError, type ShowErrorCallOptions } from './commands/showError.js';
import { clearError, type ClearErrorCallOptions } from './commands/clearError.js';
import { routeView, type RouteViewCallOptions } from './queries/routeView.js';
import { shellView, type ShellViewCallOptions } from './queries/shellView.js';
import type { CommonsDispatchDeps } from './dispatch.js';
import type { CatchError } from './commonsTypes.js';

export type CommonsApi = {
    init(params: { categoryName: string; filter: string }, options?: InitCallOptions): Promise<void>
    loadApp(params: { categoryName: string; filter: string }, options?: LoadAppCallOptions): Promise<void>
    changeFilter(params: { filter: string }, options?: ChangeFilterCallOptions): Promise<void>
    selectCategory(params: { categoryId: string }, options?: SelectCategoryCallOptions): Promise<void>
    startLogin(params: Record<string, never>, options?: StartLoginCallOptions): Promise<void>
    completeLogin(params: { search: string }, options?: CompleteLoginCallOptions): Promise<void>
    logout(params: Record<string, never>, options?: LogoutCallOptions): Promise<void>
    showError(params: { error: CatchError }, options?: ShowErrorCallOptions): Promise<void>
    clearError(params: Record<string, never>, options?: ClearErrorCallOptions): Promise<void>
    routeView(params: Record<string, never>, options?: RouteViewCallOptions): Promise<{ categoryId: string; categoryName: string; filter: string }>
    shellView(params: Record<string, never>, options?: ShellViewCallOptions): Promise<{ loading: boolean; error?: CatchError; loggedIn: boolean; sessionLabel: string }>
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
        selectCategory: (params, options) => selectCategory(params.categoryId, deps, options),
        startLogin: (_params, options) => startLogin(deps, options),
        completeLogin: (params, options) => completeLogin(params.search, deps, options),
        logout: (_params, options) => logout(deps, options),
        showError: (params, options) => showError(params.error, deps, options),
        clearError: (_params, options) => clearError(deps, options),
        routeView: (_params, options) => routeView(deps, options),
        shellView: (_params, options) => shellView(deps, options),
    };
}
