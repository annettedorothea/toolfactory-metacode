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
        begin() {
            // Domain writes are Pinia effects after server success; no local TX buffer.
        },
        commit() {},
        rollback() {
            // Server-first: failed commands never applied Pinia effects.
        }
    };

    return {
        ...runtime,
        lookups: createLookups(),
        effects: createEffects(),
        gateways: createGateways(),
        journal,
        transaction
    };
}

export function routeFromHash(): { categoryId: string; filter: string } {
    const raw = window.location.hash.replace(/^#\/?/, '');
    const [rawCategory = '', filter = 'all'] = raw.split('/');
    const categoryId = rawCategory.length > 0 ? rawCategory : 'defaultCategory';
    const normalized =
        filter === 'open' || filter === 'done' || filter === 'all' ? filter : 'all';
    return { categoryId, filter: normalized };
}

export function writeHash(categoryId: string, filter: string) {
    const next = `#/${categoryId}/${filter}`;
    if (window.location.hash !== next) {
        window.location.hash = next;
    }
    useTodoStore().categoryId = categoryId;
    useTodoStore().filter =
        filter === 'open' || filter === 'done' ? filter : 'all';
}
