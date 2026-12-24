import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { CommonsModules } from '../commonsApi.js';
import type { CommonsLookups } from '../commonsLookups.js';
import type { CommonsEffects } from '../commonsEffects.js';
import type { CommonsGateways } from '../commonsGateways.js';
import type { ShowErrorBag, ShowErrorOutcome, CatchError } from '../commonsTypes.js';
import { BAG_VERSION } from '../commonsTypes.js';

const MODULE = 'commons';
const COMMAND = 'showError';

export type ShowErrorDeps = Runtime & DevExecuteFlag & {
    lookups: CommonsLookups
    effects: CommonsEffects
    gateways: CommonsGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CommonsModules
};

export type ShowErrorCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function showError(
    error: CatchError,
    deps: ShowErrorDeps,
    options?: ShowErrorCallOptions
): Promise<void> {
    const bag: ShowErrorBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        error,
    };
    return executeShowError(bag, deps);
}

export async function executeShowError(
    bag: ShowErrorBag,
    deps: ShowErrorDeps
): Promise<void> {
    return deps.transaction.run('commons.showError', () => runShowError(bag, deps));
}

async function runShowError(
    bag: ShowErrorBag,
    deps: ShowErrorDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: ShowErrorOutcome;
    try {
        await journal('start');
        await journal('pinned');


        outcome = 'success';
        await journal('resolved', { outcome });
        await applyShowErrorEffects(outcome, bag, deps.effects);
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

export async function applyShowErrorEffects(outcome: ShowErrorOutcome, bag: ShowErrorBag, effects: CommonsEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['error'] as const);
        await effects.setError({
            error: bag.error,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
