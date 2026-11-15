import { journalWriter, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { newTodoChangedFunctions } from '../../../todos/newTodoChangedFunctions.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { NewTodoChangedBag, NewTodoChangedOutcome } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'newTodoChanged';

export type NewTodoChangedDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodosLookups
    effects: TodosEffects
    gateways: TodosGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodosModules
};

export type NewTodoChangedCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function newTodoChanged(
    value: string,
    deps: NewTodoChangedDeps,
    options?: NewTodoChangedCallOptions
): Promise<void> {
    const bag: NewTodoChangedBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        value,
    };
    return executeNewTodoChanged(bag, deps);
}

export async function executeNewTodoChanged(
    bag: NewTodoChangedBag,
    deps: NewTodoChangedDeps
): Promise<void> {
    return deps.transaction.run('todos.newTodoChanged', () => runNewTodoChanged(bag, deps));
}

async function runNewTodoChanged(
    bag: NewTodoChangedBag,
    deps: NewTodoChangedDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let stage: JournalStage = 'beforePins';
    let outcome: NewTodoChangedOutcome;
    try {
        await journal(stage);

        stage = 'beforeResolve';
        await journal(stage);


        stage = 'afterResolve';
        outcome = await newTodoChangedFunctions.resolveOutcome(bag, deps.lookups);
        await journal(stage, { outcome });
        await applyNewTodoChangedEffects(outcome, bag, deps.effects);
        stage = 'beforeReturn';
        await journal(stage, { outcome });
    } catch (error) {
        try {
            await journal(stage, { error });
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

export async function applyNewTodoChangedEffects(outcome: NewTodoChangedOutcome, bag: NewTodoChangedBag, effects: TodosEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['value'] as const);
        await effects.setDraft({
            value: bag.value,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
