import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { ReloadTodosBag, ReloadTodosOutcome, CatchError } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'reloadTodos';

export type ReloadTodosDeps = Runtime & DevExecuteFlag & {
    lookups: TodosLookups
    effects: TodosEffects
    gateways: TodosGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodosModules
};

export type ReloadTodosCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function reloadTodos(
    deps: ReloadTodosDeps,
    options?: ReloadTodosCallOptions
): Promise<void> {
    const bag: ReloadTodosBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeReloadTodos(bag, deps);
}

export async function executeReloadTodos(
    bag: ReloadTodosBag,
    deps: ReloadTodosDeps
): Promise<void> {
    return deps.transaction.run('todos.reloadTodos', () => runReloadTodos(bag, deps));
}

async function runReloadTodos(
    bag: ReloadTodosBag,
    deps: ReloadTodosDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: ReloadTodosOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.categoryId = await deps.lookups.categoryId();
        bag.categoryName = await deps.lookups.categoryName();
        bag.filter = await deps.lookups.filter();
        if (bag.todosResult !== undefined) {
            if (!deps.devExecute) {
                throw new Error('gateway stub only allowed on /dev/execute: todosResult');
            }
        } else {
            bag.todosResult = await deps.gateways.fetchTodos(bag.categoryId!);
        }
        bag.todoList = bag.todosResult!.todoList;

        outcome = 'ok';
        await journal('resolved', { outcome });
        await applyReloadTodosEffects(outcome, bag, deps.effects);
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

export async function applyReloadTodosEffects(outcome: ReloadTodosOutcome, bag: ReloadTodosBag, effects: TodosEffects): Promise<void> {
    if (outcome === 'ok') {
        requireBagFields(bag, ['categoryId', 'categoryName', 'filter'] as const);
        await effects.setRoute({
            categoryId: bag.categoryId,
            categoryName: bag.categoryName,
            filter: bag.filter,
        });
        requireBagFields(bag, ['todoList'] as const);
        await effects.setTodos({
            todoList: bag.todoList,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
