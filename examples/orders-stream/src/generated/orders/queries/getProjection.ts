import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { OrdersGateways } from '../ordersGateways.js';
import type { OrdersLookups } from '../ordersLookups.js';
import type { GetProjectionBag, CategoryTotal } from '../ordersTypes.js';
import { BAG_VERSION } from '../ordersTypes.js';

const MODULE = 'orders';
const QUERY = 'getProjection';

export type GetProjectionDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: OrdersLookups
    gateways: OrdersGateways
    journal: Journal
};

export type GetProjectionCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function getProjection(
    deps: GetProjectionDeps,
    options?: GetProjectionCallOptions
): Promise<{ totals: CategoryTotal[] }> {
    const bag: GetProjectionBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeGetProjection(bag, deps);
}

export async function executeGetProjection(
    bag: GetProjectionBag,
    deps: GetProjectionDeps
): Promise<{ totals: CategoryTotal[] }> {
    const journal = journalWriter(deps, { module: MODULE, query: QUERY }, bag);
    try {
        await journal('start');

        bag.totals = await deps.lookups.allTotals();

        await journal('done');
        return { totals: bag.totals! };
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
}
