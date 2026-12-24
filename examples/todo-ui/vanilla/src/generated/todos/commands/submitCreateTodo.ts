import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { SubmitCreateTodoBag, SubmitCreateTodoOutcome, CatchError } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'submitCreateTodo';

export type SubmitCreateTodoDeps = Runtime & DevExecuteFlag & {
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
    deps: SubmitCreateTodoDeps,
    options?: SubmitCreateTodoCallOptions
): Promise<void> {
    const bag: SubmitCreateTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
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
    let outcome: SubmitCreateTodoOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.description = await deps.lookups.draft();
        bag.dueDate = await deps.lookups.draftDueDate();
        bag.assignee = await deps.lookups.draftAssignee();
        bag.categoryId = await deps.lookups.categoryId();
        bag.categoryName = await deps.lookups.categoryName();
        bag.filter = await deps.lookups.filter();
        if (bag.created !== undefined) {
            if (!deps.devExecute) {
                throw new Error('gateway stub only allowed on /dev/execute: created');
            }
        } else {
            bag.created = await deps.gateways.apiCreateTodo(bag.description!, bag.categoryId!, bag.dueDate!, bag.assignee!);
        }

        outcome = 'success';
        await journal('resolved', { outcome });
        await applySubmitCreateTodoEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'success') {
            await deps.modules.todos.reloadTodos({}, { timestamp: bag.timestamp, credential: bag.credential });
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
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applySubmitCreateTodoEffects(outcome: SubmitCreateTodoOutcome, _bag: SubmitCreateTodoBag, effects: TodosEffects): Promise<void> {
    if (outcome === 'success') {
        await effects.clearDraft();
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
