import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { LoadUserNamesBag, LoadUserNamesOutcome, CatchError } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'loadUserNames';

export type LoadUserNamesDeps = Runtime & DevExecuteFlag & {
    lookups: TodosLookups
    effects: TodosEffects
    gateways: TodosGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodosModules
};

export type LoadUserNamesCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function loadUserNames(
    deps: LoadUserNamesDeps,
    options?: LoadUserNamesCallOptions
): Promise<void> {
    const bag: LoadUserNamesBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeLoadUserNames(bag, deps);
}

export async function executeLoadUserNames(
    bag: LoadUserNamesBag,
    deps: LoadUserNamesDeps
): Promise<void> {
    return deps.transaction.run('todos.loadUserNames', () => runLoadUserNames(bag, deps));
}

async function runLoadUserNames(
    bag: LoadUserNamesBag,
    deps: LoadUserNamesDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: LoadUserNamesOutcome;
    try {
        await journal('start');
        await journal('pinned');

        if (bag.userNamesResult !== undefined) {
            if (!deps.devExecute) {
                throw new Error('gateway stub only allowed on /dev/execute: userNamesResult');
            }
        } else {
            bag.userNamesResult = await deps.gateways.fetchUserNames();
        }
        bag.names = bag.userNamesResult!.names;

        outcome = 'ok';
        await journal('resolved', { outcome });
        await applyLoadUserNamesEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'ok') {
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
    if (outcome === 'ok') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyLoadUserNamesEffects(outcome: LoadUserNamesOutcome, bag: LoadUserNamesBag, effects: TodosEffects): Promise<void> {
    if (outcome === 'ok') {
        requireBagFields(bag, ['names'] as const);
        await effects.setUserNames({
            names: bag.names,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
