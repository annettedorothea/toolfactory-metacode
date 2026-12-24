import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import { shellViewFunctions } from '../../../commons/shellViewFunctions.js';
import type { CommonsGateways } from '../commonsGateways.js';
import type { CommonsLookups } from '../commonsLookups.js';
import type { ShellViewBag, CatchError } from '../commonsTypes.js';
import { BAG_VERSION } from '../commonsTypes.js';

const MODULE = 'commons';
const QUERY = 'shellView';

export type ShellViewDeps = Runtime & DevExecuteFlag & {
    lookups: CommonsLookups
    gateways: CommonsGateways
    journal: Journal
};

export type ShellViewCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function shellView(
    deps: ShellViewDeps,
    options?: ShellViewCallOptions
): Promise<{ loading: boolean; error?: CatchError; loggedIn: boolean; sessionLabel: string }> {
    const bag: ShellViewBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeShellView(bag, deps);
}

export async function executeShellView(
    bag: ShellViewBag,
    deps: ShellViewDeps
): Promise<{ loading: boolean; error?: CatchError; loggedIn: boolean; sessionLabel: string }> {
    const journal = journalWriter(deps, { module: MODULE, query: QUERY }, bag);
    try {
        await journal('start');

        bag.loading = await deps.lookups.loading();
        bag.found = await deps.lookups.error();
        bag.error = bag.found!.error;
        bag.loggedIn = await deps.lookups.loggedIn();
        bag.customerId = await deps.lookups.customerId();
        bag.role = await deps.lookups.role();
        await shellViewFunctions.computeSessionLabel(bag);

        await journal('done');
        return { loading: bag.loading!, error: bag.error, loggedIn: bag.loggedIn!, sessionLabel: bag.sessionLabel! };
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
}
