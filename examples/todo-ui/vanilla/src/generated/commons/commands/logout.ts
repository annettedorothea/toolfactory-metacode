import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { CommonsModules } from '../commonsApi.js';
import type { CommonsLookups } from '../commonsLookups.js';
import type { CommonsEffects } from '../commonsEffects.js';
import type { CommonsGateways } from '../commonsGateways.js';
import type { LogoutBag, LogoutOutcome } from '../commonsTypes.js';
import { BAG_VERSION } from '../commonsTypes.js';

const MODULE = 'commons';
const COMMAND = 'logout';

export type LogoutDeps = Runtime & DevExecuteFlag & {
    lookups: CommonsLookups
    effects: CommonsEffects
    gateways: CommonsGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CommonsModules
};

export type LogoutCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function logout(
    deps: LogoutDeps,
    options?: LogoutCallOptions
): Promise<void> {
    const bag: LogoutBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeLogout(bag, deps);
}

export async function executeLogout(
    bag: LogoutBag,
    deps: LogoutDeps
): Promise<void> {
    return deps.transaction.run('commons.logout', () => runLogout(bag, deps));
}

async function runLogout(
    bag: LogoutBag,
    deps: LogoutDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: LogoutOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.categoryName = await deps.lookups.categoryName();
        bag.filter = await deps.lookups.filter();

        outcome = 'success';
        await journal('resolved', { outcome });
        await applyLogoutEffects(outcome, bag, deps.effects);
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

export async function applyLogoutEffects(outcome: LogoutOutcome, _bag: LogoutBag, effects: CommonsEffects): Promise<void> {
    if (outcome === 'success') {
        await effects.clearSession();
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
