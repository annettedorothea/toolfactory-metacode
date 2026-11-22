import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { ToggleAllBag, ToggleAllOutcome } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'toggleAll';

export type ToggleAllDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodosLookups
    effects: TodosEffects
    gateways: TodosGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodosModules
};

export type ToggleAllCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function toggleAll(
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: ToggleAllDeps,
    options?: ToggleAllCallOptions
): Promise<void> {
    const bag: ToggleAllBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        categoryId,
        categoryName,
        filter,
    };
    return executeToggleAll(bag, deps);
}

export async function executeToggleAll(
    bag: ToggleAllBag,
    deps: ToggleAllDeps
): Promise<void> {
    return deps.transaction.run('todos.toggleAll', () => runToggleAll(bag, deps));
}

async function runToggleAll(
    bag: ToggleAllBag,
    deps: ToggleAllDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: ToggleAllOutcome;
    try {
        await journal('start');
        await journal('pinned');

        if (deps.simulation) {
            if (bag.toggled === undefined) {
                throw new Error('simulation: missing gateway stub toggled');
            }
        } else {
            if (bag.toggled !== undefined) {
                throw new Error('gateway stub present but simulation is off: toggled');
            }
            bag.toggled = await deps.gateways.apiToggleAll(bag.categoryId!);
        }

        outcome = 'success';
        await journal('resolved', { outcome });
        await applyToggleAllEffects(outcome, bag, deps.effects);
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

export async function applyToggleAllEffects(outcome: ToggleAllOutcome, _bag: ToggleAllBag, _effects: TodosEffects): Promise<void> {
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
