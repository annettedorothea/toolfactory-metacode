import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { CommonsModules } from '../commonsApi.js';
import type { CommonsLookups } from '../commonsLookups.js';
import type { CommonsEffects } from '../commonsEffects.js';
import type { CommonsGateways } from '../commonsGateways.js';
import type { CompleteLoginBag, CompleteLoginOutcome, CatchError } from '../commonsTypes.js';
import { BAG_VERSION } from '../commonsTypes.js';

const MODULE = 'commons';
const COMMAND = 'completeLogin';

export type CompleteLoginDeps = Runtime & DevExecuteFlag & {
    lookups: CommonsLookups
    effects: CommonsEffects
    gateways: CommonsGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CommonsModules
};

export type CompleteLoginCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function completeLogin(
    search: string,
    deps: CompleteLoginDeps,
    options?: CompleteLoginCallOptions
): Promise<void> {
    const bag: CompleteLoginBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        search,
    };
    return executeCompleteLogin(bag, deps);
}

export async function executeCompleteLogin(
    bag: CompleteLoginBag,
    deps: CompleteLoginDeps
): Promise<void> {
    return deps.transaction.run('commons.completeLogin', () => runCompleteLogin(bag, deps));
}

async function runCompleteLogin(
    bag: CompleteLoginBag,
    deps: CompleteLoginDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: CompleteLoginOutcome;
    try {
        await journal('start');
        await journal('pinned');

        if (bag.session !== undefined) {
            if (!deps.devExecute) {
                throw new Error('gateway stub only allowed on /dev/execute: session');
            }
        } else {
            bag.session = await deps.gateways.completeOauthCallback(bag.search!);
        }
        bag.categoryName = await deps.lookups.categoryName();
        bag.filter = await deps.lookups.filter();

        outcome = 'success';
        await journal('resolved', { outcome });
        await applyCompleteLoginEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'success') {
            await deps.modules.commons.loadApp({ categoryName: bag.categoryName!, filter: bag.filter! }, { timestamp: bag.timestamp, credential: bag.credential });
            await deps.modules.commons.clearError({}, { timestamp: bag.timestamp, credential: bag.credential });
        }
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        const caught: CatchError = {
            message: error instanceof Error ? error.message : String(error)
        };
        if (typeof error === 'object' && error !== null) {
            const caughtError = error as { status?: unknown; kind?: unknown; code?: unknown };
            if (typeof caughtError.status === 'number') {
                caught.status = caughtError.status;
            }
            if (typeof caughtError.kind === 'string') {
                caught.kind = caughtError.kind;
            }
            if (typeof caughtError.code === 'string' || typeof caughtError.code === 'number') {
                caught.code = String(caughtError.code);
            }
        }
        bag.error = caught;
        await deps.modules.commons.showError({ error: bag.error! }, { timestamp: bag.timestamp, credential: bag.credential });
        throw error;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyCompleteLoginEffects(outcome: CompleteLoginOutcome, bag: CompleteLoginBag, effects: CommonsEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['session'] as const);
        await effects.applySession({
            session: bag.session,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
