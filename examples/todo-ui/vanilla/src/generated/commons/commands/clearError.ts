import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { CommonsModules } from '../commonsApi.js';
import type { CommonsLookups } from '../commonsLookups.js';
import type { CommonsEffects } from '../commonsEffects.js';
import type { CommonsGateways } from '../commonsGateways.js';
import type { ClearErrorBag, ClearErrorOutcome } from '../commonsTypes.js';
import { BAG_VERSION } from '../commonsTypes.js';

const MODULE = 'commons';
const COMMAND = 'clearError';

export type ClearErrorDeps = Runtime & DevExecuteFlag & {
    lookups: CommonsLookups
    effects: CommonsEffects
    gateways: CommonsGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CommonsModules
};

export type ClearErrorCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function clearError(
    deps: ClearErrorDeps,
    options?: ClearErrorCallOptions
): Promise<void> {
    const bag: ClearErrorBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeClearError(bag, deps);
}

export async function executeClearError(
    bag: ClearErrorBag,
    deps: ClearErrorDeps
): Promise<void> {
    return deps.transaction.run('commons.clearError', () => runClearError(bag, deps));
}

async function runClearError(
    bag: ClearErrorBag,
    deps: ClearErrorDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: ClearErrorOutcome;
    try {
        await journal('start');
        await journal('pinned');


        outcome = 'success';
        await journal('resolved', { outcome });
        await applyClearErrorEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyClearErrorEffects(outcome: ClearErrorOutcome, _bag: ClearErrorBag, effects: CommonsEffects): Promise<void> {
    if (outcome === 'success') {
        await effects.unsetError();
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
