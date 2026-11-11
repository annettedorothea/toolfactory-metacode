import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { submitCreateTodoFunctions } from '../../../todoClient/submitCreateTodoFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { SubmitCreateTodoBag, SubmitCreateTodoOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'submitCreateTodo';

export type SubmitCreateTodoDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type SubmitCreateTodoCallOptions = {
    id?: string
    timestamp?: string
};

export async function submitCreateTodo(
    description: string,
    dueDate: string,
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
        description,
        dueDate,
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
    return deps.transaction.run('todoClient.submitCreateTodo', () => runSubmitCreateTodo(bag, deps));
}

async function runSubmitCreateTodo(
    bag: SubmitCreateTodoBag,
    deps: SubmitCreateTodoDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: SubmitCreateTodoOutcome;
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
            if (bag.created === undefined) {
                throw new Error('simulation: missing gateway stub created');
            }
        } else {
            if (bag.created !== undefined) {
                throw new Error('gateway stub present but simulation is off: created');
            }
            bag.created = await deps.gateways.apiCreateTodo(bag.description!, bag.categoryId!, bag.dueDate!);
        }

        stage = 'afterResolve';
        outcome = await submitCreateTodoFunctions.resolveOutcome(bag, deps.lookups);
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
        await applySubmitCreateTodoEffects(outcome, bag, deps.effects);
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

export async function applySubmitCreateTodoEffects(outcome: SubmitCreateTodoOutcome, _bag: SubmitCreateTodoBag, _effects: TodoClientEffects): Promise<void> {
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
