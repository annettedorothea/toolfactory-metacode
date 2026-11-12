import type { Journal } from '../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../utils/runtime.js';
import type { Spawn } from '../utils/spawn.js';
import type { Transaction } from '../utils/transaction.js';
import type { OrdersModules } from './ordersApi.js';
import type { OrdersLookups } from './ordersLookups.js';
import type { OrdersGateways } from './ordersGateways.js';
import type { OrdersEffects } from './ordersEffects.js';
import { executeProcessOrderLine } from './commands/processOrderLine.js';
import type { ProcessOrderLineBag } from './ordersTypes.js';
import { executeNotifyAlert } from './commands/notifyAlert.js';
import type { NotifyAlertBag } from './ordersTypes.js';
import { executeGetProjection } from './queries/getProjection.js';
import type { GetProjectionBag } from './ordersTypes.js';

export type OrdersDispatchDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: OrdersLookups
    effects: OrdersEffects
    gateways: OrdersGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: OrdersModules
};

export async function dispatch(
    op: string,
    bag: unknown,
    deps: OrdersDispatchDeps
): Promise<unknown> {
    if (op === 'processOrderLine') {
        return executeProcessOrderLine(bag as ProcessOrderLineBag, deps);
    }
    if (op === 'notifyAlert') {
        return executeNotifyAlert(bag as NotifyAlertBag, deps);
    }
    if (op === 'getProjection') {
        return executeGetProjection(bag as GetProjectionBag, deps);
    }
    throw new Error(`No dispatch handler for '${op}'`);
}
