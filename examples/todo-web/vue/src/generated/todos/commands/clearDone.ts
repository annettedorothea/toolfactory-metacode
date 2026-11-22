import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { ClearDoneBag, ClearDoneOutcome } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'clearDone';

export type ClearDoneDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodosLookups
    effects: TodosEffects
    gateways: TodosGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodosModules
};

export type ClearDoneCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function clearDone(
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: ClearDoneDeps,
    options?: ClearDoneCallOptions
): Promise<void> {
    const bag: ClearDoneBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        categoryId,
        categoryName,
        filter,
    };
    return executeClearDone(bag, deps);
}

export async function executeClearDone(
    bag: ClearDoneBag,
    deps: ClearDoneDeps
): Promise<void> {
    return deps.transaction.run('todos.clearDone', () => runClearDone(bag, deps));
}

async function runClearDone(
    bag: ClearDoneBag,
    deps: ClearDoneDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: ClearDoneOutcome;
    try {
        await journal('start');
        await journal('pinned');

        if (deps.simulation) {
            if (bag.cleared === undefined) {
                throw new Error('simulation: missing gateway stub cleared');
            }
        } else {
            if (bag.cleared !== undefined) {
                throw new Error('gateway stub present but simulation is off: cleared');
            }
            bag.cleared = await deps.gateways.apiClearDone(bag.categoryId!);
        }

        outcome = 'success';
        await journal('resolved', { outcome });
        await applyClearDoneEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'success') {
            await deps.modules.todos.reloadTodos({ categoryId: bag.categoryId!, categoryName: bag.categoryName!, filter: bag.filter! }, { timestamp: bag.timestamp, credential: bag.credential });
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

export async function applyClearDoneEffects(outcome: ClearDoneOutcome, _bag: ClearDoneBag, _effects: TodosEffects): Promise<void> {
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
