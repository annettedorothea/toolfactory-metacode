import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { CommonsGateways } from '../commonsGateways.js';
import type { CommonsLookups } from '../commonsLookups.js';
import type { RouteViewBag } from '../commonsTypes.js';
import { BAG_VERSION } from '../commonsTypes.js';

const MODULE = 'commons';
const QUERY = 'routeView';

export type RouteViewDeps = Runtime & DevExecuteFlag & {
    lookups: CommonsLookups
    gateways: CommonsGateways
    journal: Journal
};

export type RouteViewCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function routeView(
    deps: RouteViewDeps,
    options?: RouteViewCallOptions
): Promise<{ categoryId: string; categoryName: string; filter: string; loading: boolean }> {
    const bag: RouteViewBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeRouteView(bag, deps);
}

export async function executeRouteView(
    bag: RouteViewBag,
    deps: RouteViewDeps
): Promise<{ categoryId: string; categoryName: string; filter: string; loading: boolean }> {
    const journal = journalWriter(deps, { module: MODULE, query: QUERY }, bag);
    try {
        await journal('start');

        bag.categoryId = await deps.lookups.categoryId();
        bag.categoryName = await deps.lookups.categoryName();
        bag.filter = await deps.lookups.filter();
        bag.loading = await deps.lookups.loading();

        await journal('done');
        return { categoryId: bag.categoryId!, categoryName: bag.categoryName!, filter: bag.filter!, loading: bag.loading! };
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
}
