import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { createTodoFunctions } from '../../../todo/createTodoFunctions.js';
import type { TodoModules } from '../todoApi.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { CreateTodoBag, CreateTodoOutcome, Todo } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'createTodo';

export type CreateTodoDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoModules
};

export type CreateTodoCallOptions = {
    id?: string
    timestamp?: string
};

export async function createTodo(
    description: string,
    categoryId: string,
    dueDate: string | undefined,
    deps: CreateTodoDeps,
    options?: CreateTodoCallOptions
): Promise<{ todo: Todo }> {
    const bag: CreateTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        description,
        categoryId,
        dueDate,
    };
    return executeCreateTodo(bag, deps);
}

export async function executeCreateTodo(
    bag: CreateTodoBag,
    deps: CreateTodoDeps
): Promise<{ todo: Todo }> {
    return deps.transaction.run('todo.createTodo', () => runCreateTodo(bag, deps));
}

async function runCreateTodo(
    bag: CreateTodoBag,
    deps: CreateTodoDeps
): Promise<{ todo: Todo }> {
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

        if (deps.simulation) {
            if (bag.translation === undefined) {
                throw new Error('simulation: missing gateway stub translation');
            }
        } else {
            if (bag.translation !== undefined) {
                throw new Error('gateway stub present but simulation is off: translation');
            }
            bag.translation = await deps.gateways.translateToGerman(bag.description!);
        }
        await createTodoFunctions.setDone(bag, deps.lookups);
        await createTodoFunctions.setCreatedDateTime(bag, deps.lookups);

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
            deps.spawn(() => deps.modules.todo.notifyTodoCreated({ description: bag.description! }));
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
            return { todo: bag.todo! };
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyCreateTodoEffects(outcome: CreateTodoOutcome, bag: CreateTodoBag, effects: TodoEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['id', 'description', 'done', 'categoryId', 'createdDateTime'] as const);
        bag.todo = await effects.addTodo({
            id: bag.id,
            description: bag.description,
            done: bag.done,
            categoryId: bag.categoryId,
            createdDateTime: bag.createdDateTime,
            dueDate: bag.dueDate,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
