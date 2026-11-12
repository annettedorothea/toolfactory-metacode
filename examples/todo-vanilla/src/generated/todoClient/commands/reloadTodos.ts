import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { reloadTodosFunctions } from '../../../todoClient/reloadTodosFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { ReloadTodosBag, ReloadTodosOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'reloadTodos';

export type ReloadTodosDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type ReloadTodosCallOptions = {
    id?: string
    timestamp?: string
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
    return deps.transaction.run('todoClient.reloadTodos', () => runReloadTodos(bag, deps));
}

async function runReloadTodos(
    bag: ReloadTodosBag,
    deps: ReloadTodosDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: ReloadTodosOutcome;
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag,
        });

        stage = 'beforeResolve';
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag,
        });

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
        await reloadTodosFunctions.setTodoList(bag, deps.lookups);

        stage = 'afterResolve';
        outcome = await reloadTodosFunctions.resolveOutcome(bag, deps.lookups);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag,
            outcome,
        });
        await applyReloadTodosEffects(outcome, bag, deps.effects);
        stage = 'beforeReturn';
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag,
            outcome,
        });
    } catch (error) {
        try {
            await deps.journal.write({
                stage,
                module: MODULE,
                command: COMMAND,
                bagVersion: bag.bagVersion,
                appVersion: APP_VERSION,
                simulation: deps.simulation,
                devExecute: deps.devExecute,
                bag,
                error,
            });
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

export async function applyReloadTodosEffects(outcome: ReloadTodosOutcome, bag: ReloadTodosBag, effects: TodoClientEffects): Promise<void> {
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
