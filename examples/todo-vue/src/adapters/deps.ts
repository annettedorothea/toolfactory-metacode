import type { Journal } from '../generated/journal/journal.js';
import type { Transaction } from '../generated/utils/transaction.js';
import type { CreateTodoDeps } from '../generated/todoClient/commands/createTodo.js';
import { useJournalStore } from '../stores/journalStore.js';
import { useTodoStore } from '../stores/todoStore.js';
import { createEffects } from './effects.js';
import { createGateways } from './gateways.js';
import { createLookups } from './lookups.js';
import { createBrowserRuntime } from './runtime.js';

export type AppDeps = CreateTodoDeps;

export function createAppDeps(): AppDeps {
    const runtime = createBrowserRuntime();
    const journalStore = useJournalStore();

    const journal: Journal = {
        write(record) {
            journalStore.append(record);
        }
    };

    const transaction: Transaction = {
        begin() {},
        commit() {},
        rollback() {}
    };

    return {
        ...runtime,
        lookups: createLookups(),
        effects: createEffects(),
        gateways: createGateways(),
        journal,
        transaction,
        simulation: false,
        devExecute: false
    };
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
