import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { ReloadTodosBag, ReloadTodosOutcome } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'reloadTodos';

export type ReloadTodosDeps = Runtime & SimulationFlag & DevExecuteFlag & {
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
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: ReloadTodosDeps,
    options?: ReloadTodosCallOptions
): Promise<void> {
    const bag: ReloadTodosBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        categoryId,
        categoryName,
        filter,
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

        if (deps.simulation) {
            if (bag.todosResult === undefined) {
                throw new Error('simulation: missing gateway stub todosResult');
            }
        } else {
            if (bag.todosResult !== undefined) {
                throw new Error('gateway stub present but simulation is off: todosResult');
            }
            bag.todosResult = await deps.gateways.fetchTodos(bag.categoryId!);
        }
        bag.todoList = bag.todosResult!.todoList;

        outcome = 'ok';
        await journal('resolved', { outcome });
        await applyReloadTodosEffects(outcome, bag, deps.effects);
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
