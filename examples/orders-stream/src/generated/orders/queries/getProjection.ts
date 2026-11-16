import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import { getProjectionFunctions } from '../../../orders/getProjectionFunctions.js';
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
    let stage: JournalStage = 'beforePins';
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            query: QUERY,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
        });

        stage = 'beforeResolve';

        await getProjectionFunctions.setTotals(bag, deps.lookups);

        stage = 'beforeReturn';
        await deps.journal.write({
            stage,
            module: MODULE,
            query: QUERY,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
        });
        return { totals: bag.totals! };
    } catch (error) {
        try {
            await deps.journal.write({
                stage,
                module: MODULE,
                query: QUERY,
                bagVersion: bag.bagVersion,
                appVersion: APP_VERSION,
                simulation: deps.simulation,
                devExecute: deps.devExecute,
                bag: bagForJournal(bag, deps),
                error,
            });
        } catch {
        }
        throw error;
    }
}
