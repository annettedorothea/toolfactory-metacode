import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { LoadUserNamesBag, LoadUserNamesOutcome } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'loadUserNames';

export type LoadUserNamesDeps = Runtime & SimulationFlag & DevExecuteFlag & {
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

        if (deps.simulation) {
            if (bag.userNamesResult === undefined) {
                throw new Error('simulation: missing gateway stub userNamesResult');
            }
        } else {
            if (bag.userNamesResult !== undefined) {
                throw new Error('gateway stub present but simulation is off: userNamesResult');
            }
            bag.userNamesResult = await deps.gateways.fetchUserNames();
        }
        bag.names = bag.userNamesResult!.names;

        outcome = 'ok';
        await journal('resolved', { outcome });
        await applyLoadUserNamesEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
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
