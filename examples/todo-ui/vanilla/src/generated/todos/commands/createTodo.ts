import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { createTodoFunctions } from '../../../todos/createTodoFunctions.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { CreateTodoBag, CreateTodoOutcome } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'createTodo';

export type CreateTodoDeps = Runtime & DevExecuteFlag & {
    lookups: TodosLookups
    effects: TodosEffects
    gateways: TodosGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodosModules
};

export type CreateTodoCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function createTodo(
    deps: CreateTodoDeps,
    options?: CreateTodoCallOptions
): Promise<void> {
    const bag: CreateTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeCreateTodo(bag, deps);
}

export async function executeCreateTodo(
    bag: CreateTodoBag,
    deps: CreateTodoDeps
): Promise<void> {
    return deps.transaction.run('todos.createTodo', () => runCreateTodo(bag, deps));
}

async function runCreateTodo(
    bag: CreateTodoBag,
    deps: CreateTodoDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: CreateTodoOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.description = await deps.lookups.draft();
        bag.dueDate = await deps.lookups.draftDueDate();
        bag.assignee = await deps.lookups.draftAssignee();
        bag.categoryId = await deps.lookups.categoryId();
        bag.categoryName = await deps.lookups.categoryName();
        bag.filter = await deps.lookups.filter();

        outcome = await createTodoFunctions.resolveOutcome(bag);
        await journal('resolved', { outcome });
        await applyCreateTodoEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'success') {
            await deps.modules.todos.submitCreateTodo({}, { timestamp: bag.timestamp, credential: bag.credential });
        }
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
    if (outcome === 'empty') {
            return;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyCreateTodoEffects(outcome: CreateTodoOutcome, _bag: CreateTodoBag, _effects: TodosEffects): Promise<void> {
    if (outcome === 'empty') {
        return;
    }
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
