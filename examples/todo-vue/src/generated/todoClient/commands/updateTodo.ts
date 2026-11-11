import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { updateTodoFunctions } from '../../../todoClient/updateTodoFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'updateTodo';

export type UpdateTodoDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type UpdateTodoCallOptions = {
    id?: string
    timestamp?: string
};

export async function updateTodo(
    todoId: string,
    description: string,
    dueDate: string,
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: UpdateTodoDeps,
    options?: UpdateTodoCallOptions
): Promise<void> {
    const bag: UpdateTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        todoId,
        description,
        dueDate,
        categoryId,
        categoryName,
        filter,
    };
    return executeUpdateTodo(bag, deps);
}

export async function executeUpdateTodo(
    bag: UpdateTodoBag,
    deps: UpdateTodoDeps
): Promise<void> {
    return deps.transaction.run('todoClient.updateTodo', () => runUpdateTodo(bag, deps));
}

async function runUpdateTodo(
    bag: UpdateTodoBag,
    deps: UpdateTodoDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: UpdateTodoOutcome;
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


        stage = 'afterResolve';
        outcome = await updateTodoFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyUpdateTodoEffects(outcome, bag, deps.effects);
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
            await deps.modules.todoClient.submitUpdateTodo({ todoId: bag.todoId!, description: bag.description!, dueDate: bag.dueDate!, categoryId: bag.categoryId!, categoryName: bag.categoryName!, filter: bag.filter! });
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
    if (outcome === 'empty') {
            return;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyUpdateTodoEffects(outcome: UpdateTodoOutcome, _bag: UpdateTodoBag, effects: TodoClientEffects): Promise<void> {
    if (outcome === 'empty') {
        await effects.endEdit();
        return;
    }
    if (outcome === 'success') {
        await effects.endEdit();
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
