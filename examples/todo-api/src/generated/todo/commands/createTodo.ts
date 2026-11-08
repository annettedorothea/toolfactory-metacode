import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime } from '../../utils/runtime.js';
import type { Transaction } from '../../utils/transaction.js';
import { createTodoFunctions } from '../../../todo/createTodoFunctions.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { CreateTodoBag, CreateTodoOutcome, Todo } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'createTodo';

export type CreateTodoDeps = Runtime & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    transaction: Transaction
};

export type CreateTodoCallOptions = {
    id?: string
    timestamp?: string
    pins?: {
        createdDateTime?: string
        todoId?: string
    }
};

export async function createTodo(
    description: string,
    categoryId: string,
    requestedId: string | undefined,
    deps: CreateTodoDeps,
    options?: CreateTodoCallOptions
): Promise<{ todo: Todo }> {
    const bag: CreateTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        description,
        categoryId,
        requestedId,
    };
    if (options?.pins) {
        if (options.pins.createdDateTime !== undefined) {
            bag.createdDateTime = options.pins.createdDateTime;
        }
        if (options.pins.todoId !== undefined) {
            bag.todoId = options.pins.todoId;
        }
    }
    return executeCreateTodo(bag, deps);
}

export async function executeCreateTodo(
    bag: CreateTodoBag,
    deps: CreateTodoDeps
): Promise<{ todo: Todo }> {
    let stage: JournalStage = 'beforePins';
    let outcome: CreateTodoOutcome;
    await deps.transaction.begin();
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
        });

        stage = 'beforeResolve';
        if (bag.createdDateTime === undefined) {
            bag.createdDateTime = await createTodoFunctions.pinCreatedDateTime(bag, deps.lookups);
        }
        if (bag.todoId === undefined) {
            bag.todoId = await createTodoFunctions.pinTodoId(bag, deps.lookups);
        }
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
        });

        stage = 'afterResolve';
        outcome = await createTodoFunctions.resolve(bag, deps.lookups, deps.gateways);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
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
            bag,
            outcome,
        });
        await deps.transaction.commit();
    } catch (error) {
        try {
            await deps.journal.write({
                stage,
                module: MODULE,
                command: COMMAND,
                bagVersion: bag.bagVersion,
                appVersion: APP_VERSION,
                bag,
                error,
            });
        } catch {
        }
        await deps.transaction.rollback();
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
        requireBagFields(bag, ['todoId', 'description', 'done', 'categoryId', 'createdDateTime'] as const);
        bag.todo = await effects.addTodo({
            todoId: bag.todoId,
            description: bag.description,
            done: bag.done,
            categoryId: bag.categoryId,
            createdDateTime: bag.createdDateTime,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
