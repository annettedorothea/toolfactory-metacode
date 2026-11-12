import type { Journal } from '../generated/journal/journal.js';
import {
    createOrdersApi,
    type OrdersModules
} from '../generated/orders/ordersApi.js';
import type { OrdersDispatchDeps } from '../generated/orders/dispatch.js';
import type { OrdersGateways } from '../generated/orders/ordersGateways.js';
import type { Spawn } from '../generated/utils/spawn.js';
import type { Transaction } from '../generated/utils/transaction.js';
import { createNodeRuntime } from './runtime.js';
import {
    createProjectionStore,
    type OrderAlert,
    type ProjectionStore
} from './projection/store.js';

export type OrdersRuntime = {
    deps: OrdersDispatchDeps;
    store: ProjectionStore;
    flushSpawn: () => Promise<void>;
    alerts: () => OrderAlert[];
};

export function createOrdersRuntime(): OrdersRuntime {
    const store = createProjectionStore();
    const runtime = createNodeRuntime();
    const journal: Journal = {
        write() {}
    };
    const transaction: Transaction = {
        async run(_key, fn) {
            return fn();
        }
    };
    const spawnQueue: Array<() => void | Promise<void>> = [];
    const spawn: Spawn = (work) => {
        spawnQueue.push(work);
    };
    const gateways: OrdersGateways = {};

    async function flushSpawn(): Promise<void> {
        const batch = spawnQueue.splice(0, spawnQueue.length);
        for (const work of batch) {
            await work();
        }
    }

    const modules = {} as OrdersModules;
    const deps: OrdersDispatchDeps = {
        ...runtime,
        lookups: store.lookups,
        effects: store.effects,
        gateways,
        journal,
        spawn,
        transaction,
        simulation: false,
        devExecute: false,
        modules
    };
    modules.orders = createOrdersApi(deps);

    return {
        deps,
        store,
        flushSpawn,
        alerts: () => store.alerts
    };
}
