import {
    createCategoriesApi,
    type CategoriesModules
} from '../generated/categories/categoriesApi.js';
import type { CategoriesDispatchDeps } from '../generated/categories/dispatch.js';
import type { CategoriesLookups } from '../generated/categories/categoriesLookups.js';
import { createCommonsApi, type CommonsModules } from '../generated/commons/commonsApi.js';
import type { CommonsDispatchDeps } from '../generated/commons/dispatch.js';
import type { CommonsGateways } from '../generated/commons/commonsGateways.js';
import type { CommonsLookups } from '../generated/commons/commonsLookups.js';
import type { Journal } from '../generated/journal/journal.js';
import type { TodosDispatchDeps } from '../generated/todos/dispatch.js';
import { createTodosApi, type TodosModules } from '../generated/todos/todosApi.js';
import type { TodosLookups } from '../generated/todos/todosLookups.js';
import type { Spawn } from '../generated/utils/spawn.js';
import type { Transaction } from '../generated/utils/transaction.js';
import { useJournalStore } from '../stores/journalStore.js';
import { useTodoStore } from '../stores/todoStore.js';
import { createCategoriesEffects, createCommonsEffects, createTodosEffects } from './effects.js';
import { createCategoriesGateways, createTodosGateways } from './gateways.js';
import { createBrowserRuntime } from './runtime.js';

export type AppDeps = {
    modules: CommonsModules;
    commonsDeps: CommonsDispatchDeps;
    categoriesDeps: CategoriesDispatchDeps;
    todosDeps: TodosDispatchDeps;
};

export type AppDepsOptions = {
    simulation?: boolean;
    devExecute?: boolean;
};

export function createAppDeps(options: AppDepsOptions = {}): AppDeps {
    const runtime = createBrowserRuntime();
    const journalStore = useJournalStore();

    const journal: Journal = {
        write(record) {
            journalStore.append(record);
        }
    };

    const spawn: Spawn = (work) => {
        void Promise.resolve()
            .then(() => work())
            .catch((err) => {
                console.error('spawn failed', err);
            });
    };

    const loadingRoutes: Record<string, string> = {
        'commons.loadApp': 'app',
        'commons.selectCategory': 'app',
        'categories.loadForRoute': 'app',
        'categories.submitCreateCategory': 'app',
        'categories.submitRenameCategory': 'app',
        'categories.removeCategory': 'app',
        'todos.reloadTodos': 'app',
        'todos.submitCreateTodo': 'app',
        'todos.submitUpdateTodo': 'app',
        'todos.toggleTodo': 'app',
        'todos.toggleAll': 'app',
        'todos.deleteTodo': 'app',
        'todos.clearDone': 'app'
    };

    const transaction: Transaction = {
        async run(key, fn) {
            const indicator = loadingRoutes[key];
            if (!indicator) {
                return fn();
            }
            const store = useTodoStore();
            store.bumpLoading(indicator, 1);
            try {
                return await fn();
            } finally {
                store.bumpLoading(indicator, -1);
            }
        }
    };

    const shared = {
        ...runtime,
        journal,
        spawn,
        transaction,
        simulation: options.simulation ?? import.meta.env.VITE_METACODE_SIMULATION === '1',
        devExecute: options.devExecute ?? false
    };

    const modules = {} as CommonsModules;

    const commonsDeps: CommonsDispatchDeps = {
        ...shared,
        lookups: {} as CommonsLookups,
        effects: createCommonsEffects(),
        gateways: {} as CommonsGateways,
        modules
    };
    modules.commons = createCommonsApi(commonsDeps);

    const categoriesDeps: CategoriesDispatchDeps = {
        ...shared,
        lookups: {} as CategoriesLookups,
        effects: createCategoriesEffects(),
        gateways: createCategoriesGateways(),
        modules: modules as unknown as CategoriesModules
    };
    modules.categories = createCategoriesApi(categoriesDeps);

    const todosDeps: TodosDispatchDeps = {
        ...shared,
        lookups: {} as TodosLookups,
        effects: createTodosEffects(),
        gateways: createTodosGateways(),
        modules: modules as unknown as TodosModules
    };
    modules.todos = createTodosApi(todosDeps);

    return { modules, commonsDeps, categoriesDeps, todosDeps };
}

export function routeFromPath(): { categoryName: string; filter: string } {
    const raw = window.location.pathname.replace(/^\/+/, '');
    const [rawCategory = '', filter = 'all'] = raw.split('/');
    const categoryName =
        rawCategory.length > 0 ? decodeURIComponent(rawCategory) : 'defaultCategory';
    const normalized = filter === 'open' || filter === 'done' || filter === 'all' ? filter : 'all';
    return { categoryName, filter: normalized };
}

export function writePath(categoryName: string, filter: string) {
    const normalized = filter === 'open' || filter === 'done' ? filter : 'all';
    const next = `/${encodeURIComponent(categoryName)}/${normalized}`;
    if (`${window.location.pathname}${window.location.search}` !== next) {
        window.history.pushState(null, '', next);
    }
    const store = useTodoStore();
    store.categoryName = categoryName;
    store.filter = normalized;
}
