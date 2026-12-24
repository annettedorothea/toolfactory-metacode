import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { CommonsModules } from '../commonsApi.js';
import type { CommonsLookups } from '../commonsLookups.js';
import type { CommonsEffects } from '../commonsEffects.js';
import type { CommonsGateways } from '../commonsGateways.js';
import type { StartLoginBag, StartLoginOutcome, CatchError } from '../commonsTypes.js';
import { BAG_VERSION } from '../commonsTypes.js';

const MODULE = 'commons';
const COMMAND = 'startLogin';

export type StartLoginDeps = Runtime & DevExecuteFlag & {
    lookups: CommonsLookups
    effects: CommonsEffects
    gateways: CommonsGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CommonsModules
};

export type StartLoginCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function startLogin(
    deps: StartLoginDeps,
    options?: StartLoginCallOptions
): Promise<void> {
    const bag: StartLoginBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeStartLogin(bag, deps);
}

export async function executeStartLogin(
    bag: StartLoginBag,
    deps: StartLoginDeps
): Promise<void> {
    return deps.transaction.run('commons.startLogin', () => runStartLogin(bag, deps));
}

async function runStartLogin(
    bag: StartLoginBag,
    deps: StartLoginDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: StartLoginOutcome;
    try {
        await journal('start');
        await journal('pinned');

        if (bag.started !== undefined) {
            if (!deps.devExecute) {
                throw new Error('gateway stub only allowed on /dev/execute: started');
            }
        } else {
            bag.started = await deps.gateways.beginOauthLogin();
        }

        outcome = 'success';
        await journal('resolved', { outcome });
        await applyStartLoginEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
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

export async function applyStartLoginEffects(outcome: StartLoginOutcome, _bag: StartLoginBag, _effects: CommonsEffects): Promise<void> {
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
