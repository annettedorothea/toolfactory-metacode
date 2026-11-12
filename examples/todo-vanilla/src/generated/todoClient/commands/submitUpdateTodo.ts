import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { submitUpdateTodoFunctions } from '../../../todoClient/submitUpdateTodoFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { SubmitUpdateTodoBag, SubmitUpdateTodoOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'submitUpdateTodo';

export type SubmitUpdateTodoDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type SubmitUpdateTodoCallOptions = {
    id?: string
    timestamp?: string
};

export async function submitUpdateTodo(
    todoId: string,
    description: string,
    dueDate: string,
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: SubmitUpdateTodoDeps,
    options?: SubmitUpdateTodoCallOptions
): Promise<void> {
    const bag: SubmitUpdateTodoBag = {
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
    return executeSubmitUpdateTodo(bag, deps);
}

export async function executeSubmitUpdateTodo(
    bag: SubmitUpdateTodoBag,
    deps: SubmitUpdateTodoDeps
): Promise<void> {
    return deps.transaction.run('todoClient.submitUpdateTodo', () => runSubmitUpdateTodo(bag, deps));
}

async function runSubmitUpdateTodo(
    bag: SubmitUpdateTodoBag,
    deps: SubmitUpdateTodoDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: SubmitUpdateTodoOutcome;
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
            if (bag.updated === undefined) {
                throw new Error('simulation: missing gateway stub updated');
            }
        } else {
            if (bag.updated !== undefined) {
                throw new Error('gateway stub present but simulation is off: updated');
            }
            bag.updated = await deps.gateways.apiUpdateTodo(bag.todoId!, bag.description!, bag.dueDate!);
        }

        stage = 'afterResolve';
        outcome = await submitUpdateTodoFunctions.resolveOutcome(bag, deps.lookups);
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
        await applySubmitUpdateTodoEffects(outcome, bag, deps.effects);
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

export async function applySubmitUpdateTodoEffects(outcome: SubmitUpdateTodoOutcome, _bag: SubmitUpdateTodoBag, _effects: TodoClientEffects): Promise<void> {
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
