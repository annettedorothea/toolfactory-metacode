import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { SubmitUpdateTodoBag, SubmitUpdateTodoOutcome, CatchError } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'submitUpdateTodo';

export type SubmitUpdateTodoDeps = Runtime & DevExecuteFlag & {
    lookups: TodosLookups
    effects: TodosEffects
    gateways: TodosGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodosModules
};

export type SubmitUpdateTodoCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function submitUpdateTodo(
    deps: SubmitUpdateTodoDeps,
    options?: SubmitUpdateTodoCallOptions
): Promise<void> {
    const bag: SubmitUpdateTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeSubmitUpdateTodo(bag, deps);
}

export async function executeSubmitUpdateTodo(
    bag: SubmitUpdateTodoBag,
    deps: SubmitUpdateTodoDeps
): Promise<void> {
    return deps.transaction.run('todos.submitUpdateTodo', () => runSubmitUpdateTodo(bag, deps));
}

async function runSubmitUpdateTodo(
    bag: SubmitUpdateTodoBag,
    deps: SubmitUpdateTodoDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: SubmitUpdateTodoOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.todoId = await deps.lookups.editingId();
        bag.description = await deps.lookups.editedDescription();
        bag.dueDate = await deps.lookups.editedDueDate();
        bag.categoryId = await deps.lookups.categoryId();
        bag.categoryName = await deps.lookups.categoryName();
        bag.filter = await deps.lookups.filter();
        if (bag.updated !== undefined) {
            if (!deps.devExecute) {
                throw new Error('gateway stub only allowed on /dev/execute: updated');
            }
        } else {
            bag.updated = await deps.gateways.apiUpdateTodo(bag.todoId!, bag.description!, bag.dueDate!);
        }

        outcome = 'success';
        await journal('resolved', { outcome });
        await applySubmitUpdateTodoEffects(outcome, bag, deps.effects);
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

export async function applySubmitUpdateTodoEffects(outcome: SubmitUpdateTodoOutcome, _bag: SubmitUpdateTodoBag, effects: TodosEffects): Promise<void> {
    if (outcome === 'success') {
        await effects.endEdit();
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
