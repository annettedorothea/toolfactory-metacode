import { journalWriter, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { submitCreateTodoFunctions } from '../../../todos/submitCreateTodoFunctions.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { SubmitCreateTodoBag, SubmitCreateTodoOutcome } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'submitCreateTodo';

export type SubmitCreateTodoDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodosLookups
    effects: TodosEffects
    gateways: TodosGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodosModules
};

export type SubmitCreateTodoCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function submitCreateTodo(
    description: string,
    dueDate: string,
    assignee: string,
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: SubmitCreateTodoDeps,
    options?: SubmitCreateTodoCallOptions
): Promise<void> {
    const bag: SubmitCreateTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        description,
        dueDate,
        assignee,
        categoryId,
        categoryName,
        filter,
    };
    return executeSubmitCreateTodo(bag, deps);
}

export async function executeSubmitCreateTodo(
    bag: SubmitCreateTodoBag,
    deps: SubmitCreateTodoDeps
): Promise<void> {
    return deps.transaction.run('todos.submitCreateTodo', () => runSubmitCreateTodo(bag, deps));
}

async function runSubmitCreateTodo(
    bag: SubmitCreateTodoBag,
    deps: SubmitCreateTodoDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let stage: JournalStage = 'beforePins';
    let outcome: SubmitCreateTodoOutcome;
    try {
        await journal(stage);

        stage = 'beforeResolve';
        await journal(stage);

        if (deps.simulation) {
            if (bag.created === undefined) {
                throw new Error('simulation: missing gateway stub created');
            }
        } else {
            if (bag.created !== undefined) {
                throw new Error('gateway stub present but simulation is off: created');
            }
            bag.created = await deps.gateways.apiCreateTodo(bag.description!, bag.categoryId!, bag.dueDate!, bag.assignee!);
        }

        stage = 'afterResolve';
        outcome = await submitCreateTodoFunctions.resolveOutcome(bag, deps.lookups);
        await journal(stage, { outcome });
        await applySubmitCreateTodoEffects(outcome, bag, deps.effects);
        stage = 'beforeReturn';
        await journal(stage, { outcome });
        if (outcome === 'success') {
            await deps.modules.todos.reloadTodos({ categoryId: bag.categoryId!, categoryName: bag.categoryName!, filter: bag.filter! });
        }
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

export async function applySubmitCreateTodoEffects(outcome: SubmitCreateTodoOutcome, _bag: SubmitCreateTodoBag, _effects: TodosEffects): Promise<void> {
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
