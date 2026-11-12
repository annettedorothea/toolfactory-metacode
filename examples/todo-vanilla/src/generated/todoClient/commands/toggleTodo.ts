import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { toggleTodoFunctions } from '../../../todoClient/toggleTodoFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { ToggleTodoBag, ToggleTodoOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'toggleTodo';

export type ToggleTodoDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type ToggleTodoCallOptions = {
    id?: string
    timestamp?: string
};

export async function toggleTodo(
    todoId: string,
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: ToggleTodoDeps,
    options?: ToggleTodoCallOptions
): Promise<void> {
    const bag: ToggleTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        todoId,
        categoryId,
        categoryName,
        filter,
    };
    return executeToggleTodo(bag, deps);
}

export async function executeToggleTodo(
    bag: ToggleTodoBag,
    deps: ToggleTodoDeps
): Promise<void> {
    return deps.transaction.run('todoClient.toggleTodo', () => runToggleTodo(bag, deps));
}

async function runToggleTodo(
    bag: ToggleTodoBag,
    deps: ToggleTodoDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: ToggleTodoOutcome;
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
            if (bag.toggled === undefined) {
                throw new Error('simulation: missing gateway stub toggled');
            }
        } else {
            if (bag.toggled !== undefined) {
                throw new Error('gateway stub present but simulation is off: toggled');
            }
            bag.toggled = await deps.gateways.apiToggleTodo(bag.todoId!);
        }

        stage = 'afterResolve';
        outcome = await toggleTodoFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyToggleTodoEffects(outcome, bag, deps.effects);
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
        if (outcome === 'success') {
            await deps.modules.todoClient.reloadTodos({ categoryId: bag.categoryId!, categoryName: bag.categoryName!, filter: bag.filter! });
        }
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
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyToggleTodoEffects(outcome: ToggleTodoOutcome, _bag: ToggleTodoBag, _effects: TodoClientEffects): Promise<void> {
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
