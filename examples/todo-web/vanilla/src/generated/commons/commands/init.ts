import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { CommonsModules } from '../commonsApi.js';
import type { CommonsLookups } from '../commonsLookups.js';
import type { CommonsEffects } from '../commonsEffects.js';
import type { CommonsGateways } from '../commonsGateways.js';
import type { InitBag, InitOutcome } from '../commonsTypes.js';
import { BAG_VERSION } from '../commonsTypes.js';

const MODULE = 'commons';
const COMMAND = 'init';

export type InitDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: CommonsLookups
    effects: CommonsEffects
    gateways: CommonsGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CommonsModules
};

export type InitCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function init(
    categoryName: string,
    filter: string,
    deps: InitDeps,
    options?: InitCallOptions
): Promise<void> {
    const bag: InitBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        categoryName,
        filter,
    };
    return executeInit(bag, deps);
}

export async function executeInit(
    bag: InitBag,
    deps: InitDeps
): Promise<void> {
    return deps.transaction.run('commons.init', () => runInit(bag, deps));
}

async function runInit(
    bag: InitBag,
    deps: InitDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: InitOutcome;
    try {
        await journal('start');
        await journal('pinned');


        outcome = 'success';
        await journal('resolved', { outcome });
        await applyInitEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'success') {
            await deps.modules.commons.loadApp({ categoryName: bag.categoryName!, filter: bag.filter! }, { timestamp: bag.timestamp, credential: bag.credential });
        }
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

export async function applyInitEffects(outcome: InitOutcome, _bag: InitBag, _effects: CommonsEffects): Promise<void> {
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
