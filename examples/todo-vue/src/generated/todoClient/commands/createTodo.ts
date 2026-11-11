import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { createTodoFunctions } from '../../../todoClient/createTodoFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { CreateTodoBag, CreateTodoOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'createTodo';

export type CreateTodoDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type CreateTodoCallOptions = {
    id?: string
    timestamp?: string
};

export async function createTodo(
    description: string,
    dueDate: string,
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: CreateTodoDeps,
    options?: CreateTodoCallOptions
): Promise<void> {
    const bag: CreateTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        description,
        dueDate,
        categoryId,
        categoryName,
        filter,
    };
    return executeCreateTodo(bag, deps);
}

export async function executeCreateTodo(
    bag: CreateTodoBag,
    deps: CreateTodoDeps
): Promise<void> {
    return deps.transaction.run('todoClient.createTodo', () => runCreateTodo(bag, deps));
}

async function runCreateTodo(
    bag: CreateTodoBag,
    deps: CreateTodoDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: CreateTodoOutcome;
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
        outcome = await createTodoFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyCreateTodoEffects(outcome, bag, deps.effects);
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
            await deps.modules.todoClient.submitCreateTodo({ description: bag.description!, dueDate: bag.dueDate!, categoryId: bag.categoryId!, categoryName: bag.categoryName!, filter: bag.filter! });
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

export async function applyCreateTodoEffects(outcome: CreateTodoOutcome, _bag: CreateTodoBag, effects: TodoClientEffects): Promise<void> {
    if (outcome === 'empty') {
        return;
    }
    if (outcome === 'success') {
        await effects.clearDraft();
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
