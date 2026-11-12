import type { Journal } from '../generated/journal/journal.js';
import type { Spawn } from '../generated/utils/spawn.js';
import type { Transaction } from '../generated/utils/transaction.js';
import {
    createTodoClientApi,
    type TodoClientModules
} from '../generated/todoClient/todoClientApi.js';
import type { TodoClientDispatchDeps } from '../generated/todoClient/dispatch.js';
import { appendJournal, bumpLoading } from './todoStore.js';
import { createEffects } from './effects.js';
import { createGateways } from './gateways.js';
import { createLookups } from './lookups.js';
import { createBrowserRuntime } from './runtime.js';

export type AppDeps = TodoClientDispatchDeps;

export type AppDepsOptions = {
    simulation?: boolean;
};

export function createAppDeps(options: AppDepsOptions = {}): AppDeps {
    const runtime = createBrowserRuntime();

    const journal: Journal = {
        write(record) {
            appendJournal(record);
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
        'todoClient.loadApp': 'app',
        'todoClient.selectCategory': 'app',
        'todoClient.reloadTodos': 'app',
        'todoClient.submitCreateTodo': 'app',
        'todoClient.submitUpdateTodo': 'app',
        'todoClient.toggleTodo': 'app',
        'todoClient.toggleAll': 'app',
        'todoClient.deleteTodo': 'app',
        'todoClient.clearDone': 'app',
        'todoClient.submitCreateCategory': 'app',
        'todoClient.submitRenameCategory': 'app',
        'todoClient.removeCategory': 'app'
    };

    const transaction: Transaction = {
        async run(key, fn) {
            const indicator = loadingRoutes[key];
            if (!indicator) {
                return fn();
            }
            bumpLoading(indicator, 1);
            try {
                return await fn();
            } finally {
                bumpLoading(indicator, -1);
            }
        }
    };

    const modules = {} as TodoClientModules;
    const deps: AppDeps = {
        ...runtime,
        lookups: createLookups(),
        effects: createEffects(),
        gateways: createGateways(),
        journal,
        spawn,
        transaction,
        simulation: options.simulation ?? false,
        devExecute: false,
        modules
    };
    modules.todoClient = createTodoClientApi(deps);
    return deps;
}

export function routeFromPath(): { categoryName: string; filter: string } {
    const raw = window.location.pathname.replace(/^\/+/, '');
    const [rawCategory = '', filter = 'all'] = raw.split('/');
    const categoryName =
        rawCategory.length > 0 ? decodeURIComponent(rawCategory) : 'defaultCategory';
    const normalized = filter === 'open' || filter === 'done' || filter === 'all' ? filter : 'all';
    return { categoryName, filter: normalized };
}
